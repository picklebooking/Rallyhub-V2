<picture>
  <source media="(prefers-color-scheme: dark)" srcset="apps/web/public/brand/rallyhub-logo-dark.png">
  <img src="apps/web/public/brand/rallyhub-logo-light.png" alt="RallyHub" width="312" height="80">
</picture>

# RallyHub

RallyHub is a pickleball court booking and venue management platform. Players find a venue, pick court times and reserve them; venue teams run their courts, rates, bookings, payments and open-play games from a dashboard.

It is an npm-workspaces monorepo (Turborepo) with a Next.js frontend, a NestJS API on PostgreSQL, and shared UI and contract packages. It deploys to Vercel as one project with two services, and uses Cloudflare for bot protection (Turnstile) and file storage (R2).

## Contents

- [What it does](#what-it-does)
- [Architecture](#architecture)
- [Tech stack](#tech-stack)
- [Cloudflare](#cloudflare)
- [Other services](#other-services)
- [Workspace layout](#workspace-layout)
- [Getting started](#getting-started)
- [Environment variables](#environment-variables)
- [Testing and CI](#testing-and-ci)
- [Deployment notes](#deployment-notes)
- [More documentation](#more-documentation)

## What it does

**Players** (public site)

- Browse venues, view a venue page and pick court times by day, with a calendar to jump to any date inside the venue's booking window.
- Reserve one or more one-hour slots, add rental equipment, and pay the venue (QR payment with a receipt upload). A reservation is held for 30 minutes while payment is pending, with a cap on live holds per user.
- Track bookings and holds in **My bookings**, and join Open Play games.
- Sign in with email and password or Google.

**Venue teams** (dashboard at `/venue-admin`)

- Calendar (day and week), bookings, manual bookings, court closures, and Open Play games hosted by the venue or by players.
- A players list built from confirmed bookings, with CSV export.
- Owners can pause online bookings or close a venue.
- Courts, rates and opening hours, equipment rentals and payment settings.
- Team management (emailed invitations, owner and venue staff roles), collaterals (QR posters), and an activity log with CSV export and archiving.
- A page-search palette (`/` or `Cmd/Ctrl+K`) and a light and dark theme toggle.

Some dashboard areas (memberships, payouts, revenue reports, parts of rates) are designed but only partly wired. Controls that are not built yet are marked "Coming soon" in the UI.

**Platform admins** create and revoke owner invites at `/platform`, and manage tenants through the API.

## Architecture

### System overview

```text
                         Browser
                            |
                            v
            Vercel project (one domain, region sin1)
   +-----------------------------------------------------------+
   |  web service  (Next.js, App Router)                       |
   |    /                -> pages, server components           |
   |                                                           |
   |  api service  (NestJS)                                    |
   |    /api/auth/*      -> Better Auth (sessions, OAuth)      |
   |    /api/backend/*   -> REST API (path becomes /<path>)    |
   |                                                           |
   |  Vercel Cron -> /api/backend/v1/internal/reservations/expire
   +------+--------------+----------------+--------------------+
          |              |                |
          v              v                v
   PostgreSQL        Cloudflare        Resend (email)
   (Prisma 7,        - R2 buckets      Google OAuth
   pooled)           - Turnstile
```

Both services share one domain, so Better Auth cookies stay same-origin and the browser never calls the API on another host. `vercel.json` routes `/api/auth/*` and `/api/backend/*` to the API and everything else to the web app. Off Vercel (`npm run dev`, Docker Compose, `next start`), the web app's `next.config.mjs` proxies those two paths to `API_INTERNAL_URL` instead.

### Request flow

1. The browser talks only to the web origin. Client code calls the API through the shared Axios client (`apps/web/lib/axios.ts`) at `NEXT_PUBLIC_API_URL` (`/api/backend`), wrapped in TanStack Query hooks (`apps/web/hooks/`).
2. Server components and route guards call the API server-to-server using `API_INTERNAL_URL`, which Vercel injects through a service binding.
3. The API authenticates the session with Better Auth, checks tenant and venue authorization, then runs business logic against PostgreSQL through Prisma.
4. HTTP request and response types live in `packages/shared` (`@workspace/shared`) and are imported type-only by both apps, so the two sides cannot drift.

### Backend (NestJS)

Thin controllers call injectable services, which call repositories. Prisma calls live in repositories and business decisions in services. Feature modules under `apps/api/src/`:

| Module | Responsibility |
| --- | --- |
| `auth`, `authorization` | Better Auth setup (email, Google, optional Turnstile) and role and scope checks |
| `tenant`, `tenant-member`, `owner-invites` | Businesses, owner and staff membership, venue team, invite-only onboarding |
| `venues`, `courts`, `venue-closures` | Venue profile and settings, courts, opening hours, closures |
| `public` | Unauthenticated venue and availability reads for the marketplace |
| `court-book`, `reservations` | Availability, booking, reservation lifecycle, payments and proof, hold expiry |
| `open-play` | Open Play games and seats |
| `equipment` | Rental catalog, stock and checkout add-ons |
| `activity-log` | Audit trail, CSV export and an archive table |
| `storage`, `mail` | R2 uploads and signed links; transactional email through Resend |
| `config`, `common` | Rate limiting, database config, guards and middleware |

### Data model

Prisma schema: `apps/api/prisma/schema.prisma`. Migrations are committed under `apps/api/prisma/migrations/`.

```text
Tenant (business, billing) --< Venue (physical location, timezone)
   |                              |--< Court
   |                              |--< VenueOpeningHours, VenueBookingSettings
   |                              |--< VenueClosure
   |                              `--< Equipment
   `--< TenantMember (OWNER or STAFF, optionally scoped to one venue)

User --< Reservation --< CourtBooking (one per court-hour)
                    `--< ReservationEquipment
Venue --< OpenPlaySeat, ActivityLog (+ ActivityLogArchive)
```

- A **tenant** is the business; a **venue** is a location owned by exactly one tenant. Users and sessions are shared across tenants, so one account can book at any venue.
- Data is scoped by `tenantId` and `venueId` (a `Reservation` carries `venueId`, and the tenant follows from the venue). Authorization resolves access from `TenantMember` rows.
- A `Reservation` has an optional `userId` and `guestName`/`guestPhone`, so a venue can record manual bookings for walk-ins and phone requests.
- Times are stored as instants and displayed in the venue's own timezone.

### Reservation lifecycle

```text
AWAITING_PAYMENT --(player marks paid + proof)--> PAYMENT_SUBMITTED --(venue confirms)--> CONFIRMED
       |                                                  |
       |                                                  `--(venue rejects)--> CANCELLED
       `--(30 minute hold lapses)--> EXPIRED
```

Reservations come from the site (`ONLINE`) or from the dashboard (`MANUAL`). A daily Vercel Cron job calls `GET /api/backend/v1/internal/reservations/expire`, authenticated with the `CRON_SECRET` bearer token, to expire stale holds. Reservation emails (created, payment submitted, confirmed, rejected) go out after the database write commits, so a mail failure never undoes a booking action.

### Auth, authorization and abuse limits

- **Better Auth** mounted in NestJS through `@thallesp/nestjs-better-auth`, with the Prisma adapter. Email and password plus Google OAuth. Email verification is sent on sign-up and enforced for reservations only when `EMAIL_VERIFICATION_REQUIRED=true`.
- **Authorization** is role-based per tenant (owner or staff), optionally scoped to one venue, and enforced in the API. The web app's protected routes (`app/(protected)/**`) also check access server-side.
- **Rate limiting**: Nest's throttler guards the REST API per IP; Better Auth has its own stricter limits on `/api/auth/*`; tenant admin actions have a per-user limit. See `AUTH_IP_ADDRESS_HEADER` and `TRUST_PROXY_HOPS` below.
- **Bot protection**: Cloudflare Turnstile on email sign-in, sign-up and password reset (see [Cloudflare](#cloudflare)).

### Frontend (Next.js)

- App Router. Public routes in `app/(site)/` (home, venues, venue page, Open Play, My bookings, sign-in and sign-up, onboarding, legal pages). Dashboard routes in `app/(protected)/` (`/venue-admin/*`, `/settings`, `/dashboard`).
- Server state with TanStack Query; forms with React Hook Form and Zod schemas (`lib/validations/`); Axios wrappers in `lib/api/`.
- UI from `@workspace/ui` (shadcn/ui on Radix) styled with Tailwind CSS v4 and shared theme tokens. Light and dark mode are supported everywhere; the venue dashboard also offers selectable brand themes.
- A global loading overlay (a bouncing pickleball) covers page navigations; same-page updates such as calendar date changes use in-place URL updates instead.

## Tech stack

| Layer | Choice |
| --- | --- |
| Monorepo | npm workspaces, Turborepo, TypeScript 5.9 |
| Runtime | Node.js 22 (22.22.1 or later; Vercel and CI run 22) |
| Frontend | Next.js 16 (App Router), React 19, Tailwind CSS 4, shadcn/ui on Radix, Framer Motion |
| Frontend data | TanStack Query 5, Axios, React Hook Form, Zod 4, Better Auth client |
| UI extras | Recharts (revenue charts), react-day-picker (calendars), Leaflet and react-leaflet (venue maps), Sonner (toasts), Lucide icons |
| Backend | NestJS 11 on Express, class-validator and class-transformer DTOs, `@nestjs/throttler` |
| Database | PostgreSQL through Prisma 7 with the `pg` driver adapter (`@prisma/adapter-pg`); Prisma Postgres in production |
| Auth | Better Auth 1.7 (`@thallesp/nestjs-better-auth`, `@better-auth/prisma-adapter`), Google OAuth |
| File storage | Cloudflare R2 through the S3 API (`@aws-sdk/client-s3`, `@aws-sdk/s3-request-presigner`) |
| Bot protection | Cloudflare Turnstile |
| Email | Resend |
| Hosting | Vercel (two services, one domain, Cron); Docker Compose for local and Docker-capable hosts |
| Testing | Jest and Supertest (API), Node's built-in test runner (web `lib/`) |
| CI | GitHub Actions: lint, typecheck, build, web tests, and API tests against Postgres |

## Cloudflare

RallyHub uses two Cloudflare products. Both are optional in local development and have safe fallbacks.

### Turnstile (bot check on auth)

- **What it protects**: email sign-in, sign-up and password reset. The Google OAuth button is unaffected.
- **Browser**: `apps/web/components/auth/turnstile-widget.tsx` loads Cloudflare's script (`challenges.cloudflare.com/turnstile/v0/api.js`) and renders the widget in the auth form. The single-use token is sent in the `x-captcha-response` header, and the widget resets after every failed attempt because tokens cannot be reused.
- **Server**: `getTurnstilePlugins()` in `apps/api/src/auth/auth.ts` adds Better Auth's `captcha` plugin with the `cloudflare-turnstile` provider, which verifies the token with Cloudflare before the auth handler runs. A missing token returns `400 MISSING_RESPONSE`; a rejected one returns `403 VERIFICATION_FAILED`.
- **Configuration**: the check is on only when `TURNSTILE_SECRET_KEY` is set (API, backend-only). Set `NEXT_PUBLIC_TURNSTILE_SITE_KEY` (web) to the matching site key, or sign-in and sign-up are rejected for a missing token. Leave both unset to disable it. For local development, Cloudflare's published test keys always pass: site key `1x00000000000000000000AA`, secret `1x0000000000000000000000000000000AA` (and `2x0000000000000000000000000000000AA` always fails, for testing the rejection path). Leave `TURNSTILE_SECRET_KEY` unset when running the API tests.

### R2 (uploads)

R2 holds the files users upload. The API never proxies file bytes: it issues short-lived presigned links and the browser uploads or downloads directly.

| Bucket | Contents | Access |
| --- | --- | --- |
| Private (`R2_BUCKET`) | Venue payment QR images (`qr/<venueId>/`) and receipt screenshots (`receipts/<venueId>/<reservationId>/`) | Signed links only, valid for 5 minutes. Only the booker and the venue's staff get download links. |
| Public (`R2_PUBLIC_BUCKET`, optional) | Venue photos and logos (`venues/`) | Permanent links on `R2_PUBLIC_BASE_URL`, a custom domain on the bucket. |

- **Uploads** use presigned `PUT` links. Accepted types are JPEG, PNG and WebP up to 5 MB, and the bucket's CORS rule must allow `PUT` from each web origin.
- **Without the public bucket**, venue photos fall back to 5-minute signed links, which works but expires.
- **Local development**: with `R2_ENABLED=false` the API uses a built-in in-memory fake storage. In production the upload endpoints return 503 ("Uploads are not configured") until `R2_ENABLED=true`, rather than faking storage.
- **Setup**: the full dashboard walkthrough (account, buckets, scoped API token, CORS, custom domain, env vars, troubleshooting) is in [docs/R2-SETUP.md](docs/R2-SETUP.md).

## Other services

- **PostgreSQL**: local Docker Postgres (published on host port 5433), or Prisma Postgres in production. The running API prefers `DATABASE_POOLED_URL`; migrations use the direct `DATABASE_URL`.
- **Google OAuth**: sign-in with Google. The Google profile photo is stored on the user and shown in the dashboard. Setup is below under [Google OAuth setup](#google-oauth-setup).
- **Resend**: transactional email with three modes (console, sandbox, live). See [docs/EMAIL.md](docs/EMAIL.md) and [docs/RESEND-SETUP.md](docs/RESEND-SETUP.md).
- **Vercel Cron**: the daily reservation-hold expiry sweep (`vercel.json`).

## Workspace layout

```text
apps/
  web/                 # Next.js App Router frontend
  api/                 # NestJS backend, Prisma schema and migrations
packages/
  ui/                  # Shared shadcn/ui components, hooks, styles, and utilities (@workspace/ui)
  shared/              # HTTP contract types shared by web and api (@workspace/shared)
  eslint-config/       # Shared ESLint configs
  typescript-config/   # Shared TypeScript configs
docs/                  # Architecture, setup guides and the API/Postman collection
```

## Getting started

Install dependencies once from the repository root (do not install separately inside `apps/web` or `apps/api`):

```bash
npm install
```

Run all apps in development mode:

```bash
npm run dev
```

Run a specific workspace:

```bash
npm run dev -w web
npm run dev -w api
```

Default local URLs:

- Web: http://localhost:3000
- API: http://localhost:3001 when run through Docker Compose, or the Nest default port when run directly unless configured otherwise

## Environment variables

Example env files are committed for each runtime:

```text
.env.example             # Docker Compose/root-level defaults
apps/web/.env.example    # Next.js frontend variables
apps/api/.env.example    # NestJS API and Prisma variables
```

For local development, copy the examples you need:

```bash
cp .env.example .env
cp apps/web/.env.example apps/web/.env.local
cp apps/api/.env.example apps/api/.env
```

Do not commit real `.env` files. They are ignored by Git.

Important variables:

- `NEXT_PUBLIC_API_URL`: browser-facing API path. Keep this as `/api/backend` so browser requests are same-origin.
- `API_INTERNAL_URL`: server-only API origin. Locally this is `http://localhost:3001`; on Vercel the `web` service's binding injects it, so do not set it there.
- `BETTER_AUTH_SECRET`: long random, backend-only session secret.
- `BETTER_AUTH_URL`: the public web origin (not the API origin).
- `BETTER_AUTH_TRUSTED_ORIGINS`: comma-separated allowed web origins for Better Auth mutations.
- `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`: optional backend-only Google OAuth credential pair; set both or neither.
- `TURNSTILE_SECRET_KEY` (api), `NEXT_PUBLIC_TURNSTILE_SITE_KEY` (web): optional Cloudflare Turnstile pair. Set both or neither. See [Cloudflare](#cloudflare).
- `R2_ENABLED`, `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_BUCKET`: Cloudflare R2 storage for QR codes and receipts (all required when `R2_ENABLED=true`). `R2_PUBLIC_BUCKET` and `R2_PUBLIC_BASE_URL` (set both or neither) add the public bucket for venue photos.
- `RESEND_API_KEY`, `MAIL_FROM_DOMAIN`, `MAIL_SANDBOX_TO`, `EMAIL_VERIFICATION_REQUIRED`: transactional email. See [docs/EMAIL.md](docs/EMAIL.md).
- `CRON_SECRET`: bearer token for the reservation-hold expiry endpoint that Vercel Cron calls.
- `PORT`: internal port used by the NestJS API.
- `DATABASE_URL`: Prisma database connection string. On a hosted database, the **direct** connection: migrations and dev tools use it.
- `DATABASE_POOLED_URL`: optional pooled connection the running API prefers over `DATABASE_URL`. Set it on Vercel; leave it unset locally.
- `CORS_ORIGIN`: comma-separated browser origins allowed by the API.
- `AUTH_IP_ADDRESS_HEADER`: header Better Auth reads the client IP from for the sign-in/sign-up limit (default `x-forwarded-for`, which Vercel sets to the client address). Off Vercel (Docker Compose, plain `next start`) the web app's proxy passes the client's own `x-forwarded-for` through, so clients could dodge the sign-in limit: point this at a header your proxy overwrites.
- `TRUST_PROXY_HOPS`: proxy hops Express trusts in `x-forwarded-for` for `req.ip`, which keys the global per-IP limit (default `1`, for Vercel). It does not affect Better Auth. Set `0` when no proxy in front overwrites or appends to that header. `RATE_LIMIT_*`, `AUTH_RATE_LIMIT_*` and `TENANT_ADMIN_RATE_LIMIT_*` tune the limits (see `apps/api/.env.example`). On startup the API logs which header and hop count are active.
- `POSTGRES_DB`, `POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_PORT`: Docker Postgres settings.

## Claude Code Agents

This repository includes specialized agents in `.claude/agents/` to help with development tasks when using [Claude Code](https://claude.ai/code):

- **rallyhub-expert** - Full-stack expert for cross-cutting features, architectural questions, and contract changes between frontend/backend. Use for non-trivial work that touches both apps/web and apps/api.
- **code-reviewer** - Reviews diffs/PRs for blast radius, security risks, regression potential, and convention adherence before merging.
- **migration-writer** - Guides Prisma schema changes. Edits `schema.prisma` and provides the exact migration command to run. Never hand-writes migration SQL.
- **pr-describer** - Drafts or updates PR descriptions to match the repo's `.github/PULL_REQUEST_TEMPLATE.md` format.
- **repo-lookup** - Fast lookups for "where is X" / "what does Y export" questions. Use for quick file/symbol searches.
- **ui-consistency-checker** - Checks frontend components for light/dark mode support, theme token usage, and `@workspace/ui` primitive usage.

Agents are automatically available when using Claude Code in this repository. They enforce the conventions defined in `AGENTS.md` and `CLAUDE.md`.

## Common Commands

```bash
npm run build
npm run lint
npm run typecheck
npm run format
```

Workspace-specific examples:

```bash
npm run build -w web
npm run build -w api
npm run test -w api
```

Prisma commands:

```bash
npm run db:generate
npm run db:migrate:deploy
```

`npm run build -w api` automatically runs `prisma generate` before compiling NestJS. Production database migrations should still be run intentionally with `npm run db:migrate:deploy` against the target database.

## Testing and CI

```bash
npm run test -w web          # Node test runner over apps/web/lib/**/*.test.mts
npm run test -w api          # Jest; DB-backed suites are skipped without TEST_DATABASE_URL
```

The API's HTTP and integration suites need a disposable Postgres database. Create one (for example `rallyhub_test`), apply migrations to it with `DATABASE_URL="$TEST_DATABASE_URL" npm run db:migrate:deploy -w api`, and export `TEST_DATABASE_URL` in your shell (Jest does not read `.env`). Run them with `TURNSTILE_SECRET_KEY` unset, or the harness's email sign-ups will be rejected by the bot check.

GitHub Actions (`.github/workflows/ci.yml`) runs two jobs on every pull request: `checks` (install, `prisma generate`, lint, typecheck, build, web tests) and `api-tests` (migrates a Postgres service database, then runs the API suite). Vercel also builds a preview deployment.

## Testing the API

A Postman collection for every API route lives in `docs/api/postman/`. To test the admin-only routes, make your account a platform admin with `npm run dev:make-admin -w api -- you@example.com`. Setup, sign-in, the run order and who can do what are in [docs/api/README.md](docs/api/README.md).

## Installing Packages

Always install from the monorepo root.

Frontend-only dependency:

```bash
npm install <package> -w web
```

Backend-only dependency:

```bash
npm install <package> -w api
```

Shared UI dependency:

```bash
npm install <package> -w @workspace/ui
```

Root dev tooling:

```bash
npm install -D <package>
```

## Shared UI

Shared UI components live in `packages/ui` and are imported through `@workspace/ui`.

Example:

```tsx
import { Button } from "@workspace/ui/components/button";
```

Add shadcn components from the repository root using the configured workspace paths.

```bash
npx shadcn@latest add button -c apps/web
```

## Docker

Run the full local stack with Docker Compose:

```bash
docker compose up --build
```

The apps will be available at:

- Web: http://localhost:3000
- API: http://localhost:3001
- Postgres: localhost:5433

Build production images separately:

```bash
docker build --target web -t rallyhub-web .
docker build --target api -t rallyhub-api .
```

The Docker API container connects to Postgres with the internal hostname `postgres`.

When running backend commands from your host machine, use the localhost URL in `apps/api/.env`:

```env
DATABASE_URL="postgresql://postgres:postgres@localhost:5433/rallyhub_monorepo?schema=public"
```

When running inside Docker Compose, the API uses:

```env
DATABASE_URL="postgresql://postgres:postgres@postgres:5432/rallyhub_monorepo?schema=public"
```

Apply local Docker migrations intentionally with:

```bash
docker compose run --rm api npm run db:migrate:deploy -w api
```

To remove the local Docker database volume and start fresh:

```bash
docker compose down -v
```

## Deployment Notes

RallyHub deploys to Vercel as **one project with two services**, configured in the root `vercel.json` ([Vercel Services](https://vercel.com/docs/services), beta):

| Service | Root | Public paths | Notes |
| --- | --- | --- | --- |
| `web` | `apps/web` | everything else (`/`) | Next.js. Calls the API from server code through a binding that injects `API_INTERNAL_URL`. |
| `api` | `apps/api` | `/api/auth/*`, `/api/backend/*` | NestJS. Sees `/api/backend/<path>` as `/<path>`; `/api/auth/*` keeps its path. Build runs `npm run vercel-build` (`prisma generate`, `prisma migrate deploy`, `nest build`). |

Both services share one domain, so Better Auth cookies stay same-origin and the browser never calls the API on another host. In the Vercel project, leave the Root Directory at the repository root and the framework preset unset: `vercel.json` owns the build settings.

Project environment variables (shared by both services; set them for Production and, with their own values, Preview):

| Variable | Value |
| --- | --- |
| `DATABASE_URL` | The deployed database's **direct** connection (Prisma Postgres: `db.prisma.io`). The build migrates it on every API deployment, so give Preview its own database. |
| `DATABASE_POOLED_URL` | The same database's **pooled** connection (`pooled.db.prisma.io`). The running API uses it; direct connections are capped low (10 on Free and Starter, 5 reserved). |
| `BETTER_AUTH_SECRET` | Long random secret (`openssl rand -base64 32`). |
| `BETTER_AUTH_URL`, `BETTER_AUTH_TRUSTED_ORIGINS`, `CORS_ORIGIN` | The project's public origin, e.g. `https://rallyhub.example.com`. |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | Production OAuth client. Required: the API does not start without them. |
| `NEXT_PUBLIC_API_URL` | `/api/backend` (also the default). |
| `R2_ENABLED` and the `R2_*` credentials | Required for real uploads. Without `R2_ENABLED=true` the upload endpoints return 503 in production. See [docs/R2-SETUP.md](docs/R2-SETUP.md). |
| `TURNSTILE_SECRET_KEY`, `NEXT_PUBLIC_TURNSTILE_SITE_KEY` | Optional bot check. Set both (the site key is read by the web app at build time) or neither. |
| `RESEND_API_KEY`, `MAIL_FROM_DOMAIN` | Live transactional email. See [docs/EMAIL.md](docs/EMAIL.md). |
| `CRON_SECRET` | Bearer token Vercel Cron sends to the reservation expiry endpoint. |

Do not set `API_INTERNAL_URL` in Vercel: the binding generates it per deployment. Do not set `NODE_ENV` or `PORT`, and never set `AUTH_DEV_BYPASS_EMAIL`. Rate-limit variables can stay unset; their defaults suit Vercel.

Run all services locally the way Vercel does with `vercel dev`. Plain `npm run dev` still works: off Vercel, the web app's `next.config.mjs` proxies `/api/auth/*` and `/api/backend/*` to `API_INTERNAL_URL`.

### Google OAuth setup

1. Sign in to [Google Cloud Console](https://console.cloud.google.com/) using the Google account that should own RallyHub's OAuth configuration, then create or select the RallyHub project.
2. Go to **APIs & Services → OAuth consent screen**. Choose **External** for a normal public app or **Internal** only for a Google Workspace-only app. Enter the app name, support email, and developer contact. While the app remains in Testing, add each Gmail address allowed to test sign-in under **Test users**.
3. Go to **APIs & Services → Credentials → Create Credentials → OAuth client ID**, choose **Web application**, and create one client for local development and one for production.
4. On the local client, add `http://localhost:3000` as an authorized JavaScript origin and `http://localhost:3000/api/auth/callback/google` as an authorized redirect URI.
5. On the production client, add `https://rallyhub.example.com` as an authorized JavaScript origin and `https://rallyhub.example.com/api/auth/callback/google` as an authorized redirect URI. Replace `rallyhub.example.com` with the project's Vercel or custom domain.
6. Copy each client ID and secret to the matching environment as `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET`. Never put the secret in a `NEXT_PUBLIC_` variable or Git.
7. Deploy, then test `Continue with Google` from both `/sign-in` and `/sign-up`.

Google requires exact callback URIs. For preview OAuth, use a stable preview web domain registered in Google Cloud, or create a separate preview client; do not use a broad Vercel wildcard callback.

Docker is for local development or Docker-capable hosts. Vercel does not deploy Docker images directly.

## More documentation

- [docs/MULTI_TENANT_ARCHITECTURE.md](docs/MULTI_TENANT_ARCHITECTURE.md): the original multi-tenant design plan (tenant and venue model, roles, onboarding). Treat it as design intent; the code and Prisma schema are the source of truth.
- [docs/R2-SETUP.md](docs/R2-SETUP.md): Cloudflare R2 buckets, token, CORS and env vars.
- [docs/EMAIL.md](docs/EMAIL.md) and [docs/RESEND-SETUP.md](docs/RESEND-SETUP.md): email delivery modes and Resend setup.
- [docs/OWNER-INVITES.md](docs/OWNER-INVITES.md): invite-only venue owner onboarding.
- [docs/api/README.md](docs/api/README.md): Postman collection and how to call the API.
- [AGENTS.md](AGENTS.md) and [CLAUDE.md](CLAUDE.md): conventions for AI agents working in this repo.
