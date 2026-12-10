# PickArena SG — Pickleball Court Booking (PWA)

Multi-owner, multi-site court booking for Singapore. Next.js 15 (App Router) · TypeScript ·
PostgreSQL + Prisma · Tailwind v4 + shadcn/ui · HitPay payments · installable PWA.

## Quick start

```bash
pnpm install
pnpm db:up          # Postgres 16 in Docker on localhost:5446
cp .env.example .env  # then set AUTH_SECRET (openssl rand -hex 32)
pnpm db:migrate     # applies schema + booking overlap constraint
pnpm db:seed        # demo orgs, venues, courts, pricing, events, users
pnpm dev            # http://localhost:3070
```

Demo accounts (local seed data, password is in `prisma/seed.ts`):

| Email | Role |
| --- | --- |
| `player@example.com` | Player |
| `owner@kallangpickle.sg` | Owner of Kallang Pickle Co. (2 venues) |
| `owner@sentosapickle.sg` | Owner of Sentosa Paddle & Pickle (1 venue) |
| `admin@pickarena.sg` | Platform super admin (all orgs, onboard new owners) |

## Domain model

```
Organization (venue owner, optional own HitPay keys)
 ├─ OrgMember (User + role: OWNER | MANAGER | STAFF)
 └─ Venue (site: hours, slot length, base rate, timezone)
     ├─ Court (indoor/outdoor, active flag)
     │   └─ CourtBlock (maintenance, coaching, event, reserved, closed)
     ├─ PriceRule (days × hours → hourly rate, priority)
     └─ Event (programs shown in the venue carousel)
Order (online checkout via HitPay, or walk-in paid at the counter) ─ Booking[] (court + time range)
```

* **No double booking**: a Postgres `EXCLUDE USING gist` constraint rejects overlapping
  `PENDING`/`CONFIRMED` bookings on the same court, so races are safe.
* **Blocked court time**: `CourtBlock`s can't overlap each other (exclusion constraint), and the
  `court_time_guard` trigger stops a booking landing on a block or a block on an active booking
  (serialised per court with an advisory lock).
* **Walk-ins**: staff book from the admin Schedule; the order has no user account
  (`guestName`/`guestPhone`), provider `COUNTER`, and is confirmed immediately.
* **Holds**: checkout creates a `PENDING` order holding the slots for
  `BOOKING_HOLD_MINUTES`; unpaid holds expire automatically.
* **Prices are computed server-side** from price rules; adjacent slots merge into one booking.
* Payment arriving after a hold expired and the slot was re-sold → `REFUND_REQUIRED`.

## Payments (HitPay)

* No `HITPAY_API_KEY` → built-in **mock checkout** (`/pay/mock/:id`) for local testing.
* Set `HITPAY_API_KEY` / `HITPAY_SALT` (sandbox) to use the real HitPay Payment Request API.
  Each organization can also store its own keys (Admin → Settings) so payouts go straight to the owner.
* Confirmation happens two ways: the webhook `POST /api/webhooks/hitpay` (HMAC-verified,
  legacy form + JSON event formats) and a status check on the redirect back to
  `/bookings/:id` — the latter makes localhost work without a public webhook URL.
  To receive webhooks locally, expose port 3070 (e.g. a tunnel) and set `APP_URL` to it.

## Project structure

```
src/
  app/
    (member)/          mobile-first player app: venues, venue home, booking, my bookings, auth
    admin/             owner dashboard: /admin/o/[org]/{schedule,bookings,venues,events,settings}
    api/webhooks/      HitPay webhook
    manifest.ts        PWA manifest  (service worker: public/sw.js)
  features/            domain modules — server logic + their UI
    auth/              JWT cookie session, login/register actions, middleware token helpers
    venues/            public venue queries & cards
    booking/           availability, pricing, holds, slot finder, order service, actions
    schedule/          front-desk schedule: court blocks, walk-ins, day board
    payments/          HitPay client (+ signature verification) and payment service
    admin/             org access control (role ranks), queries, actions, admin UI
  components/          shared UI: shadcn/ui, mobile shell, brand, form fields
  lib/                 db, env validation, money, time (Asia/Singapore)
prisma/                schema, migrations, seed
```

## Scripts

`pnpm dev` · `pnpm build` · `pnpm typecheck` · `pnpm lint` · `pnpm db:migrate` · `pnpm db:seed` · `pnpm db:reset`
