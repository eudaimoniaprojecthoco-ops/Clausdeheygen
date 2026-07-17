-- Seed data. Replace the stripe_price_id placeholders with the real Price
-- IDs from your Stripe dashboard (or via `stripe prices create`) before
-- going live — see README.md "Stripe setup".

insert into public.credit_packages (name, credits, price_cents, stripe_price_id, sort_order)
values
  ('Starter Pack', 50, 499, 'price_replace_with_50_credits', 1),
  ('Fan Pack', 100, 899, 'price_replace_with_100_credits', 2),
  ('Superfan Pack', 250, 1999, 'price_replace_with_250_credits', 3),
  ('Champion Pack', 500, 3499, 'price_replace_with_500_credits', 4),
  ('Legend Pack', 1000, 5999, 'price_replace_with_1000_credits', 5)
on conflict (stripe_price_id) do nothing;

insert into public.competitions (name, slug, description, status, starts_at, ends_at)
values (
  'Arena of Talent: Season 1',
  'season-1',
  'One arena. One hundred contestants. Every vote decides who survives.',
  'active',
  now(),
  now() + interval '30 days'
)
on conflict (slug) do nothing;

insert into public.rounds (competition_id, name, phase, sort_order, status, vote_cost, power_vote_multiplier, starts_at, ends_at)
select id, 'Qualifiers', 'qualifiers', 1, 'active', 1, 5, now(), now() + interval '7 days'
from public.competitions where slug = 'season-1'
on conflict do nothing;
