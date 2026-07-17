-- Arena of Talent — business-logic functions
-- All balance-mutating logic lives here as SECURITY DEFINER functions so the
-- "balance in wallets == sum(wallet_transactions.amount) == never negative"
-- invariant holds no matter what the client sends.

-- ---------------------------------------------------------------------------
-- New user -> profile + wallet + 50 free credits, atomically, the moment
-- auth.users gets a row (works identically for email/password and every
-- OAuth provider, since they all insert into auth.users the same way).
-- ---------------------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  starter_credits constant integer := 50;
begin
  insert into public.profiles (id, display_name, avatar_url)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name', split_part(new.email, '@', 1)),
    new.raw_user_meta_data ->> 'avatar_url'
  )
  on conflict (id) do nothing;

  insert into public.wallets (user_id, balance)
  values (new.id, starter_credits)
  on conflict (user_id) do nothing;

  insert into public.wallet_transactions (user_id, type, amount, balance_after, metadata)
  values (new.id, 'bonus', starter_credits, starter_credits, jsonb_build_object('reason', 'signup_bonus'));

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------------
-- cast_vote: the only way a vote row (and the matching credit debit) can be
-- created. Runs as the calling user (auth.uid()), SECURITY DEFINER only to
-- reach past the revoked table grants — every check below still uses
-- auth.uid(), never a caller-supplied user id.
-- ---------------------------------------------------------------------------
create or replace function public.cast_vote(
  p_round_id uuid,
  p_contestant_id uuid,
  p_vote_type text default 'standard',
  p_ip_address text default null,
  p_user_agent text default null
)
returns json
language plpgsql
security definer
set search_path = public
as $$
declare
  v_voter_id uuid := auth.uid();
  v_round public.rounds%rowtype;
  v_contestant public.contestants%rowtype;
  v_cost integer;
  v_balance integer;
  v_votes_last_hour integer;
  v_votes_last_day integer;
  v_max_votes_per_hour constant integer := 60;
  v_max_votes_per_day constant integer := 300;
  v_vote_id uuid;
  v_tally public.round_contestants%rowtype;
begin
  if v_voter_id is null then
    raise exception 'not_authenticated' using errcode = '28000';
  end if;

  if p_vote_type not in ('standard', 'power') then
    raise exception 'invalid_vote_type' using errcode = '22023';
  end if;

  select * into v_round from public.rounds where id = p_round_id for share;
  if not found then
    raise exception 'round_not_found' using errcode = 'P0002';
  end if;
  if v_round.status <> 'active' then
    raise exception 'round_not_active' using errcode = 'P0001';
  end if;

  select * into v_contestant from public.contestants where id = p_contestant_id for share;
  if not found then
    raise exception 'contestant_not_found' using errcode = 'P0002';
  end if;
  if v_contestant.status not in ('approved', 'active') then
    raise exception 'contestant_not_votable' using errcode = 'P0001';
  end if;

  -- no self-voting, and a contestant cannot be voted on outside of a round
  -- they are actually entered into
  if v_contestant.user_id is not null and v_contestant.user_id = v_voter_id then
    raise exception 'self_voting_forbidden' using errcode = '42501';
  end if;
  if v_contestant.competition_id <> v_round.competition_id then
    raise exception 'contestant_not_in_round' using errcode = 'P0001';
  end if;

  -- rate limiting: configurable ceilings per voter, checked against the
  -- append-only votes ledger itself (no separate counters to drift)
  select count(*) into v_votes_last_hour from public.votes
    where voter_id = v_voter_id and created_at > now() - interval '1 hour';
  if v_votes_last_hour >= v_max_votes_per_hour then
    raise exception 'rate_limited_hourly' using errcode = 'P0001';
  end if;

  select count(*) into v_votes_last_day from public.votes
    where voter_id = v_voter_id and created_at > now() - interval '1 day';
  if v_votes_last_day >= v_max_votes_per_day then
    raise exception 'rate_limited_daily' using errcode = 'P0001';
  end if;

  v_cost := v_round.vote_cost * (case when p_vote_type = 'power' then v_round.power_vote_multiplier else 1 end);

  -- lock the wallet row for the duration of the transaction so concurrent
  -- votes from the same user can never both read a stale balance
  select balance into v_balance from public.wallets where user_id = v_voter_id for update;
  if not found then
    raise exception 'wallet_not_found' using errcode = 'P0002';
  end if;
  if v_balance < v_cost then
    raise exception 'insufficient_credits' using errcode = 'P0001';
  end if;

  update public.wallets set balance = balance - v_cost, updated_at = now() where user_id = v_voter_id
    returning balance into v_balance;

  insert into public.votes (round_id, contestant_id, voter_id, vote_type, credits_spent, ip_address, user_agent)
  values (p_round_id, p_contestant_id, v_voter_id, p_vote_type, v_cost, nullif(p_ip_address, '')::inet, p_user_agent)
  returning id into v_vote_id;

  insert into public.wallet_transactions (user_id, type, amount, balance_after, reference_id, metadata)
  values (v_voter_id, 'vote_spend', -v_cost, v_balance, v_vote_id,
          jsonb_build_object('round_id', p_round_id, 'contestant_id', p_contestant_id, 'vote_type', p_vote_type));

  insert into public.round_contestants (round_id, contestant_id, votes_count, credits_total)
  values (p_round_id, p_contestant_id, 1, v_cost)
  on conflict (round_id, contestant_id)
    do update set votes_count = public.round_contestants.votes_count + 1,
                  credits_total = public.round_contestants.credits_total + v_cost
  returning * into v_tally;

  return json_build_object(
    'vote_id', v_vote_id,
    'credits_spent', v_cost,
    'balance', v_balance,
    'votes_count', v_tally.votes_count,
    'credits_total', v_tally.credits_total
  );
end;
$$;

revoke all on function public.cast_vote(uuid, uuid, text, text, text) from public;
grant execute on function public.cast_vote(uuid, uuid, text, text, text) to authenticated;

-- ---------------------------------------------------------------------------
-- fulfill_purchase: called from the Stripe webhook (service role) after a
-- checkout.session.completed event. Idempotent on stripe_session_id so a
-- Stripe retry can never double-credit a wallet.
-- ---------------------------------------------------------------------------
create or replace function public.fulfill_purchase(
  p_user_id uuid,
  p_package_id uuid,
  p_stripe_session_id text,
  p_stripe_payment_intent text,
  p_credits integer,
  p_amount_cents integer,
  p_currency text default 'usd'
)
returns json
language plpgsql
security definer
set search_path = public
as $$
declare
  v_purchase_id uuid;
  v_balance integer;
  v_inserted boolean := false;
begin
  insert into public.purchases (user_id, package_id, stripe_session_id, stripe_payment_intent, credits_awarded, amount_cents, currency, status)
  values (p_user_id, p_package_id, p_stripe_session_id, p_stripe_payment_intent, p_credits, p_amount_cents, p_currency, 'completed')
  on conflict (stripe_session_id) do nothing
  returning id into v_purchase_id;

  if v_purchase_id is null then
    -- already processed this Stripe session; report current balance and exit
    select balance into v_balance from public.wallets where user_id = p_user_id;
    return json_build_object('already_processed', true, 'balance', v_balance);
  end if;

  v_inserted := true;

  insert into public.wallets (user_id, balance)
  values (p_user_id, p_credits)
  on conflict (user_id) do update set balance = public.wallets.balance + p_credits, updated_at = now()
  returning balance into v_balance;

  insert into public.wallet_transactions (user_id, type, amount, balance_after, reference_id, metadata)
  values (p_user_id, 'purchase', p_credits, v_balance, v_purchase_id,
          jsonb_build_object('stripe_session_id', p_stripe_session_id, 'amount_cents', p_amount_cents));

  return json_build_object('already_processed', not v_inserted, 'purchase_id', v_purchase_id, 'balance', v_balance);
end;
$$;

revoke all on function public.fulfill_purchase(uuid, uuid, text, text, integer, integer, text) from public;
-- Intentionally not granted to authenticated: only the service-role webhook
-- calls this (service role bypasses grants), so client code can never credit
-- its own wallet.

-- ---------------------------------------------------------------------------
-- Leaderboard: read-only, callable by anon/authenticated for public pages.
-- ---------------------------------------------------------------------------
create or replace function public.get_round_leaderboard(p_round_id uuid)
returns table (
  contestant_id uuid,
  name text,
  country text,
  photo_url text,
  votes_count integer,
  credits_total integer,
  rank bigint,
  eliminated boolean
)
language sql
stable
security definer
set search_path = public
as $$
  select
    c.id as contestant_id,
    c.name,
    c.country,
    c.photo_url,
    rc.votes_count,
    rc.credits_total,
    rank() over (order by rc.credits_total desc) as rank,
    rc.eliminated
  from public.round_contestants rc
  join public.contestants c on c.id = rc.contestant_id
  where rc.round_id = p_round_id
  order by rc.credits_total desc;
$$;

revoke all on function public.get_round_leaderboard(uuid) from public;
grant execute on function public.get_round_leaderboard(uuid) to anon, authenticated;
