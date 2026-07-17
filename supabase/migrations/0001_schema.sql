-- Arena of Talent — core schema
-- Run via `supabase db push` or the Supabase SQL editor, in file order.

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- profiles: one row per auth.users row, public-safe fields only.
-- ---------------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  username text unique,
  display_name text,
  country text,
  avatar_url text,
  role text not null default 'user' check (role in ('user', 'admin')),
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- wallets: one credit balance per user. Never write to this table directly
-- from client code — only the SECURITY DEFINER functions and the Stripe
-- webhook (service role) may mutate it, so balance and wallet_transactions
-- never drift apart.
-- ---------------------------------------------------------------------------
create table if not exists public.wallets (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  balance integer not null default 0 check (balance >= 0),
  updated_at timestamptz not null default now()
);

create table if not exists public.wallet_transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  type text not null check (type in ('bonus', 'purchase', 'vote_spend', 'refund', 'admin_adjust')),
  amount integer not null, -- positive = credit in, negative = debit out
  balance_after integer not null check (balance_after >= 0),
  reference_id uuid,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists wallet_transactions_user_id_idx on public.wallet_transactions (user_id, created_at desc);

-- ---------------------------------------------------------------------------
-- competitions / rounds
-- ---------------------------------------------------------------------------
create table if not exists public.competitions (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  description text,
  status text not null default 'upcoming' check (status in ('upcoming', 'active', 'completed')),
  trailer_url text,
  banner_url text,
  starts_at timestamptz,
  ends_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.rounds (
  id uuid primary key default gen_random_uuid(),
  competition_id uuid not null references public.competitions (id) on delete cascade,
  name text not null,
  phase text not null check (phase in ('qualifiers', 'heats', 'semifinals', 'finals', 'bonus')),
  sort_order integer not null default 0,
  status text not null default 'upcoming' check (status in ('upcoming', 'active', 'completed')),
  vote_cost integer not null default 1 check (vote_cost > 0),
  power_vote_multiplier integer not null default 5 check (power_vote_multiplier >= 1),
  starts_at timestamptz,
  ends_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists rounds_competition_id_idx on public.rounds (competition_id, sort_order);

-- ---------------------------------------------------------------------------
-- contestants
-- ---------------------------------------------------------------------------
create table if not exists public.contestants (
  id uuid primary key default gen_random_uuid(),
  competition_id uuid not null references public.competitions (id) on delete cascade,
  user_id uuid references public.profiles (id) on delete set null, -- the contestant's own account, if any (blocks self-voting)
  submitted_by uuid references public.profiles (id) on delete set null,
  name text not null,
  bio text,
  country text,
  talent_description text,
  photo_url text,
  video_url text,
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected', 'active', 'eliminated', 'winner')),
  created_at timestamptz not null default now()
);

create index if not exists contestants_competition_id_idx on public.contestants (competition_id, status);

-- round_contestants: a contestant's participation + running tally within one round
create table if not exists public.round_contestants (
  id uuid primary key default gen_random_uuid(),
  round_id uuid not null references public.rounds (id) on delete cascade,
  contestant_id uuid not null references public.contestants (id) on delete cascade,
  votes_count integer not null default 0 check (votes_count >= 0),
  credits_total integer not null default 0 check (credits_total >= 0),
  rank integer,
  advanced boolean not null default false,
  eliminated boolean not null default false,
  unique (round_id, contestant_id)
);

create index if not exists round_contestants_round_id_idx on public.round_contestants (round_id, credits_total desc);

-- ---------------------------------------------------------------------------
-- votes: append-only ledger. Inserts happen only inside cast_vote() — direct
-- table grants are revoked below so the vote_cost/self-vote/rate-limit
-- checks can never be bypassed from the client.
-- ---------------------------------------------------------------------------
create table if not exists public.votes (
  id uuid primary key default gen_random_uuid(),
  round_id uuid not null references public.rounds (id) on delete cascade,
  contestant_id uuid not null references public.contestants (id) on delete cascade,
  voter_id uuid not null references public.profiles (id) on delete cascade,
  vote_type text not null default 'standard' check (vote_type in ('standard', 'power')),
  credits_spent integer not null check (credits_spent > 0),
  ip_address inet,
  user_agent text,
  created_at timestamptz not null default now()
);

create index if not exists votes_voter_id_created_at_idx on public.votes (voter_id, created_at desc);
create index if not exists votes_round_contestant_idx on public.votes (round_id, contestant_id);

-- ---------------------------------------------------------------------------
-- Stripe: credit packages catalog + purchase ledger
-- ---------------------------------------------------------------------------
create table if not exists public.credit_packages (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  credits integer not null check (credits > 0),
  price_cents integer not null check (price_cents > 0),
  stripe_price_id text not null unique,
  active boolean not null default true,
  sort_order integer not null default 0
);

create table if not exists public.purchases (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  package_id uuid references public.credit_packages (id),
  stripe_session_id text not null unique,
  stripe_payment_intent text,
  credits_awarded integer not null check (credits_awarded > 0),
  amount_cents integer not null,
  currency text not null default 'usd',
  status text not null default 'pending' check (status in ('pending', 'completed', 'failed', 'refunded')),
  created_at timestamptz not null default now()
);

create index if not exists purchases_user_id_idx on public.purchases (user_id, created_at desc);

-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.wallets enable row level security;
alter table public.wallet_transactions enable row level security;
alter table public.competitions enable row level security;
alter table public.rounds enable row level security;
alter table public.contestants enable row level security;
alter table public.round_contestants enable row level security;
alter table public.votes enable row level security;
alter table public.credit_packages enable row level security;
alter table public.purchases enable row level security;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles where id = auth.uid() and role = 'admin'
  );
$$;

-- profiles
create policy "profiles are publicly readable" on public.profiles
  for select using (true);
create policy "users update own profile" on public.profiles
  for update using (auth.uid() = id);
create policy "admins manage profiles" on public.profiles
  for all using (public.is_admin()) with check (public.is_admin());

-- wallets: read-only to owner; all writes go through SECURITY DEFINER functions
create policy "users read own wallet" on public.wallets
  for select using (auth.uid() = user_id);
create policy "admins read all wallets" on public.wallets
  for select using (public.is_admin());

-- wallet_transactions: read-only history for the owner
create policy "users read own transactions" on public.wallet_transactions
  for select using (auth.uid() = user_id);
create policy "admins read all transactions" on public.wallet_transactions
  for select using (public.is_admin());

-- competitions / rounds: public read, admin write
create policy "competitions are publicly readable" on public.competitions
  for select using (true);
create policy "admins manage competitions" on public.competitions
  for all using (public.is_admin()) with check (public.is_admin());

create policy "rounds are publicly readable" on public.rounds
  for select using (true);
create policy "admins manage rounds" on public.rounds
  for all using (public.is_admin()) with check (public.is_admin());

-- contestants: public read of non-pending entries; anyone signed in can submit
-- their own pending entry; only admins can approve/reject/edit status.
create policy "approved contestants are publicly readable" on public.contestants
  for select using (status <> 'pending' or auth.uid() = submitted_by or public.is_admin());
create policy "authenticated users submit contestants" on public.contestants
  for insert with check (auth.uid() = submitted_by and status = 'pending');
create policy "admins manage contestants" on public.contestants
  for update using (public.is_admin()) with check (public.is_admin());
create policy "admins delete contestants" on public.contestants
  for delete using (public.is_admin());

-- round_contestants: public read, admin write (vote counts are only mutated
-- by cast_vote(), which runs as SECURITY DEFINER)
create policy "round_contestants are publicly readable" on public.round_contestants
  for select using (true);
create policy "admins manage round_contestants" on public.round_contestants
  for all using (public.is_admin()) with check (public.is_admin());

-- votes: users can see their own vote history only; no direct insert grant
create policy "users read own votes" on public.votes
  for select using (auth.uid() = voter_id);
create policy "admins read all votes" on public.votes
  for select using (public.is_admin());

-- credit_packages: public read of active packages
create policy "active packages are publicly readable" on public.credit_packages
  for select using (active or public.is_admin());
create policy "admins manage packages" on public.credit_packages
  for all using (public.is_admin()) with check (public.is_admin());

-- purchases: users read their own purchase/receipt history
create policy "users read own purchases" on public.purchases
  for select using (auth.uid() = user_id);
create policy "admins read all purchases" on public.purchases
  for select using (public.is_admin());

-- Revoke direct table writes that must instead go through SECURITY DEFINER
-- functions (cast_vote) or the service-role Stripe webhook. RLS alone isn't
-- enough here because an "authenticated users insert own votes" policy would
-- still let a client insert a vote row for 0 credits — the whole point of
-- cast_vote() is that the row and the wallet debit happen atomically.
revoke insert, update, delete on public.votes from authenticated;
revoke insert, update, delete on public.wallets from authenticated;
revoke insert, update, delete on public.wallet_transactions from authenticated;
revoke insert, update, delete on public.purchases from authenticated;
