-- Admin-only credit adjustments, e.g. compensating a user or correcting an
-- error. Authorization is enforced inside the function via is_admin() —
-- granting EXECUTE to `authenticated` is safe because a non-admin caller
-- gets rejected before any row is touched.
create or replace function public.admin_adjust_credits(
  p_user_id uuid,
  p_amount integer,
  p_reason text default null
)
returns json
language plpgsql
security definer
set search_path = public
as $$
declare
  v_balance integer;
begin
  if not public.is_admin() then
    raise exception 'not_authorized' using errcode = '42501';
  end if;

  if p_amount = 0 then
    raise exception 'amount_required' using errcode = '22023';
  end if;

  select balance into v_balance from public.wallets where user_id = p_user_id for update;
  if not found then
    raise exception 'wallet_not_found' using errcode = 'P0002';
  end if;
  if v_balance + p_amount < 0 then
    raise exception 'insufficient_credits' using errcode = 'P0001';
  end if;

  update public.wallets set balance = balance + p_amount, updated_at = now()
    where user_id = p_user_id
    returning balance into v_balance;

  insert into public.wallet_transactions (user_id, type, amount, balance_after, metadata)
  values (p_user_id, 'admin_adjust', p_amount, v_balance, jsonb_build_object('reason', coalesce(p_reason, '')));

  return json_build_object('balance', v_balance);
end;
$$;

revoke all on function public.admin_adjust_credits(uuid, integer, text) from public;
grant execute on function public.admin_adjust_credits(uuid, integer, text) to authenticated;
