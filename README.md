# Arena of Talent

An international talent competition platform — Hunger-Games-meets-MrBeast energy. Contestants perform, the
audience votes with credits, rounds eliminate down to a winner.

**Stack:** Next.js 15 (App Router) + TypeScript + Tailwind CSS + Supabase (Auth, Postgres, Storage, Realtime) + Stripe.

## What's implemented

- **Signup + 50 free credits** — a Postgres trigger (`handle_new_user`, `supabase/migrations/0002_functions.sql`)
  fires the instant a row lands in `auth.users`, for email/password *and* every OAuth provider. It creates the
  `profiles` row, the `wallets` row with balance 50, and a `bonus` entry in `wallet_transactions`. This can't be
  skipped by a client bug or a closed tab, because it never depends on client code running.
- **Wallet & transaction ledger** — `wallets.balance` is a cached total; `wallet_transactions` is the append-only
  source of truth (`bonus` / `purchase` / `vote_spend` / `refund` / `admin_adjust`). Balance can never go negative
  (`CHECK (balance >= 0)`).
- **Voting** — `cast_vote()` (SQL, `SECURITY DEFINER`) is the *only* way a vote can be recorded. In one
  transaction it: checks the round is active, checks the contestant is votable and in that round's competition,
  blocks self-voting, enforces hourly/daily rate limits, computes cost (`vote_cost`, or `vote_cost *
  power_vote_multiplier` for a "power vote"), locks and debits the wallet, inserts the vote, and upserts the
  round's live tally — see `supabase/migrations/0002_functions.sql`. Direct `INSERT` on `votes`/`wallets` is
  revoked from the `authenticated` role, so this logic can't be bypassed from the client.
- **Real-time leaderboard** — `get_round_leaderboard()` returns ranked standings; `LeaderboardTable` subscribes to
  Supabase Realtime on `round_contestants` and re-fetches on every change, so vote counts update live for every
  viewer without a page refresh.
- **Stripe credit purchases** — `/api/stripe/checkout` creates a Checkout Session for a `credit_packages` row;
  `/api/stripe/webhook` verifies the signature and calls `fulfill_purchase()` (idempotent on
  `stripe_session_id`, so a Stripe retry can never double-credit a wallet). Credits are only ever added *after*
  Stripe confirms payment — never optimistically.
- **Contestant entry** — `/contestants/new` uploads photo/video to Supabase Storage and inserts a `pending`
  contestant row; admins approve/reject from `/admin/contestants`.
- **Rounds & phases** — `competitions` → `rounds` (`qualifiers` / `heats` / `semifinals` / `finals` / `bonus`),
  each with its own `vote_cost` and `power_vote_multiplier` for MrBeast-style twist rounds.
- **Admin dashboard** (`/admin`, gated by `profiles.role = 'admin'` in `middleware.ts`) — approve/reject/eliminate
  contestants, create competitions/rounds, transition round status, adjust a user's credit balance
  (`admin_adjust_credits()`), signups/revenue/top-voter/geographic analytics, CSV export of users and purchases.
- **Fraud & fairness** — email verification (Supabase Auth default), per-user hourly/daily vote rate limits (in
  `cast_vote()`), Cloudflare Turnstile CAPTCHA on the vote form, self-voting blocked at the DB level, RLS on
  every table.
- **Legal** — `/rules` (international eligibility, no-purchase-necessary, anti-gambling disclaimer, GDPR) and
  `/privacy`. Treat both as a **starting draft** — have counsel review before real-money launch.

## What's stubbed / next

- OAuth buttons call `signInWithOAuth({ provider: "google" | "apple" })` — you still need to enable and configure
  each provider in the Supabase dashboard (Authentication → Providers).
- Email/push notifications (new round, vote confirmation, favorite advanced) are not wired up — pair Supabase's
  webhook/Edge Functions with an email provider (Resend, Postmark) or a push service.
- Multi-language i18n is not implemented (noted as optional in the spec).
- `fulfill_purchase` credits round-level tallies are per-round; if you want a global "lifetime credits bought"
  stat beyond what `wallet_transactions` already gives you, add a view.

## Local setup

1. **Install dependencies**
   ```bash
   npm install
   ```

2. **Create a Supabase project**, then in the SQL editor run the migrations in order:
   ```
   supabase/migrations/0001_schema.sql
   supabase/migrations/0002_functions.sql
   supabase/migrations/0003_seed.sql       -- demo competition + placeholder credit packages
   supabase/migrations/0004_storage.sql
   supabase/migrations/0005_admin_functions.sql
   supabase/migrations/0006_admin_analytics.sql
   ```
   (Or `supabase db push` if you have the Supabase CLI linked to the project.)

   Promote your own account to admin after signing up once:
   ```sql
   update public.profiles set role = 'admin' where id = '<your-auth-user-id>';
   ```

3. **Stripe setup**
   - Create 5 Prices in the Stripe dashboard (or `stripe prices create --unit-amount=499 --currency=usd
     --product-data.name="Starter Pack"`, etc.) matching the packages in `0003_seed.sql`.
   - Update `credit_packages.stripe_price_id` for each row to the real Price ID.
   - Add a webhook endpoint pointing at `/api/stripe/webhook` listening for `checkout.session.completed`; copy
     its signing secret into `STRIPE_WEBHOOK_SECRET`. For local dev, use `stripe listen --forward-to
     localhost:3000/api/stripe/webhook`.

4. **Copy `.env.example` to `.env.local`** and fill in Supabase + Stripe + (optionally) Turnstile keys.

5. **Run it**
   ```bash
   npm run dev
   ```

## Security notes

- All balance mutations happen inside `SECURITY DEFINER` SQL functions; direct table writes to `wallets`,
  `wallet_transactions`, `votes`, and `purchases` are revoked from the `authenticated` Postgres role. The
  service-role key (used only in the Stripe webhook) is the one exception, and it never touches the browser.
- RLS is enabled on every table; `is_admin()` gates every admin write.
- Upload limits are enforced both client-side (`/contestants/new`) and at the Storage bucket level
  (`file_size_limit`, `allowed_mime_types` in `0004_storage.sql`) — a client-side bypass still hits the bucket
  ceiling.
- Storage upload policies restrict each user to writing under their own `${user.id}/...` folder.

## Scalability notes

- Vote writes are the hot path during finals. `cast_vote()` does a single `FOR UPDATE` row lock on the voter's
  own wallet row (not a table-wide lock), so concurrent votes from *different* users never block each other.
- `round_contestants` holds the pre-aggregated tally so the leaderboard is an indexed lookup, not a `COUNT(*)`
  over the full `votes` ledger, even with millions of vote rows.
- Realtime leaderboard updates are per-round (`filter: round_id=eq.<id>`), so load scales with viewers-per-round,
  not with total site traffic.
- For very high finals traffic, consider fronting `/api/votes/cast` with a queue (e.g. a lightweight
  Postgres-backed queue or Upstash) if wallet-row lock contention from a single wildly popular contestant's
  voters becomes a bottleneck — not needed at moderate scale.

## Project structure

```
src/app/                  Next.js App Router pages + API routes
src/app/admin/            Admin dashboard (contestants, rounds, competitions, users, analytics)
src/app/api/stripe/       Checkout session creation + webhook handler
src/app/api/votes/cast/   Vote-casting API (CAPTCHA verify -> cast_vote RPC)
src/components/           Shared UI (Navbar, VoteButton, LeaderboardTable, ...)
src/lib/supabase/         Browser/server/middleware Supabase clients
supabase/migrations/      Full SQL schema, functions, RLS policies, seed data
```
