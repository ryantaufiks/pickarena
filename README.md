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

* No `HITPAY_API_KEY` → built-in **mock checkout** (`/pay/mock/:id`) for local testing. In
  production it is disabled unless `ALLOW_MOCK_PAYMENTS="true"`; venues without keys then refuse
  online bookings instead of confirming them for free.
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

## User management & security

Super admins get **Admin → Users** (`/admin/users`):

* Search and filter every account by role (super admin / owner / manager / staff / player) and status.
* Create accounts — optionally straight into an organization as owner, manager or staff. Leave the
  password blank to generate a strong temporary one (shown once) and force a change at first sign-in.
* Per user: edit profile, change platform role, add/remove organization memberships and change
  their role, reset password, sign out everywhere, suspend/reactivate, delete (only without bookings).
* Guard rails: you can't demote, suspend or delete yourself; the last active super admin and the
  last owner of an organization are protected.
* Every change is written to an **audit log** shown on the user's page (who, what, when, sign-in IP).

Everyone can change their own password and profile at `/account/security`. Sessions are
versioned JWTs: a password change/reset, role change, suspension or "sign out everywhere" bumps
the user's `sessionVersion`, which invalidates every existing cookie immediately. Sign-in is
rate limited per IP and per IP+email (in-memory; use a shared store if you run several instances).

> The seed's demo accounts share a public password. On any internet-facing deployment, reset
> their passwords (or suspend/delete them) from Admin → Users.

## Photos

Managers upload photos in **Admin → Venues → (venue)**: a gallery of up to 12 photos per venue
(pick the cover, reorder, delete), one photo per court (tap the court's thumbnail), and an
optional image per event. Players see the cover on venue cards and the venue hero, a gallery
with a full-screen viewer, and court photos under Facilities.

* The browser downsizes photos before upload (so large phone photos and iPhone HEIC work);
  the server re-encodes every image with sharp to WebP (2000 px + 720 px), applies EXIF
  rotation and strips all metadata including GPS. Non-images are rejected.
* Files live in `UPLOAD_DIR` (default `storage/uploads`, git-ignored) and are served from
  `/media/...` with immutable caching. Deleting a photo, court, event or venue removes its files.
* **Back up `UPLOAD_DIR` together with the database.**

## Push notifications

Web Push (VAPID) through the service worker — no third-party service. Users opt in per device
from **Account → Notifications** (also prompted on a confirmed booking; admins via the bell link).

| Event | Who |
| --- | --- |
| Booking confirmed (payment received) | Player |
| New booking | Everyone in the venue's organization |
| Game starts within 60 min | Player (in-process scheduler, once per order) |
| Cancelled by the venue / refunded / slot lost after hold expired | Player |

* Needs `VAPID_PUBLIC_KEY` / `VAPID_PRIVATE_KEY` and https. Sends run after the response
  (`after()`), never block or fail a booking; dead subscriptions (404/410) are pruned.
* iPhone/iPad: only for the installed app (Share → Add to Home Screen, iOS 16.4+).
* The service worker isn't registered by `pnpm dev`, so test push on a production build.
* The reminder loop runs inside the server (single instance). With several instances, run
  `sendDueReminders()` from one cron job instead.

## Deployment

Production runs `next start` behind a reverse proxy or tunnel (this deployment: Cloudflare Tunnel →
`127.0.0.1:3070`).

```bash
pnpm install && pnpm prisma migrate deploy && pnpm build   # first deploy; later: pnpm release
cp deploy/pickarena.service ~/.config/systemd/user/   # adjust WorkingDirectory
systemctl --user daemon-reload && systemctl --user enable --now pickarena
loginctl enable-linger "$USER"                       # keep it running without a login session
```

* Set `APP_URL` to the public https URL and a strong `AUTH_SECRET` (`openssl rand -hex 32`).
* Cookies are `Secure` in production, so serve the site over https.
* After pulling changes: `pnpm release` — installs, migrates, builds into `.next-release` while
  the live build keeps serving, swaps, restarts, health-checks and rolls back on failure.
  Logs: `journalctl --user -u pickarena -f`.
* `pnpm dev` uses the same port — stop the service first if you need the dev server.

## Scripts

`pnpm dev` · `pnpm build` · `pnpm typecheck` · `pnpm lint` · `pnpm db:migrate` · `pnpm db:seed` · `pnpm db:reset`
