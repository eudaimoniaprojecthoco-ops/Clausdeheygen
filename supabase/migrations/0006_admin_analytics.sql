-- Read-only analytics for the admin dashboard. Each function checks
-- is_admin() itself, so granting EXECUTE to `authenticated` is safe.

create or replace function public.get_admin_summary()
returns json
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_result json;
begin
  if not public.is_admin() then
    raise exception 'not_authorized' using errcode = '42501';
  end if;

  select json_build_object(
    'total_signups', (select count(*) from public.profiles),
    'total_revenue_cents', (select coalesce(sum(amount_cents), 0) from public.purchases where status = 'completed'),
    'total_votes_cast', (select count(*) from public.votes),
    'total_credits_spent', (select coalesce(sum(credits_spent), 0) from public.votes),
    'pending_contestants', (select count(*) from public.contestants where status = 'pending')
  ) into v_result;

  return v_result;
end;
$$;

revoke all on function public.get_admin_summary() from public;
grant execute on function public.get_admin_summary() to authenticated;

create or replace function public.get_top_voters(p_limit integer default 10)
returns table (
  voter_id uuid,
  display_name text,
  country text,
  total_credits_spent bigint,
  total_votes bigint
)
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  if not public.is_admin() then
    raise exception 'not_authorized' using errcode = '42501';
  end if;

  return query
    select v.voter_id, p.display_name, p.country, sum(v.credits_spent)::bigint, count(*)::bigint
    from public.votes v
    join public.profiles p on p.id = v.voter_id
    group by v.voter_id, p.display_name, p.country
    order by sum(v.credits_spent) desc
    limit p_limit;
end;
$$;

revoke all on function public.get_top_voters(integer) from public;
grant execute on function public.get_top_voters(integer) to authenticated;

create or replace function public.get_geo_distribution()
returns table (country text, signups bigint)
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  if not public.is_admin() then
    raise exception 'not_authorized' using errcode = '42501';
  end if;

  return query
    select coalesce(p.country, 'Unknown'), count(*)::bigint
    from public.profiles p
    group by p.country
    order by count(*) desc;
end;
$$;

revoke all on function public.get_geo_distribution() from public;
grant execute on function public.get_geo_distribution() to authenticated;
