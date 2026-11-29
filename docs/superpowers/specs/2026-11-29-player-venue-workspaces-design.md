# Venue Workspace Access Design

(File name kept for continuity. Scope: venue/tenant workspace access, plus one player page, My Bookings. A player dashboard and an Open Play overview were dropped on 2026-11-29 and are future work.)

## Goal

Only people with an active venue membership can see the venue/tenant workspace. Everyone else is sent away before any manager UI renders, and the only signed-in page a player needs is My Bookings. API authorization stays authoritative.

## Current State

- `apps/web/app/(protected)/layout.tsx` requires a signed-in user and wraps every protected route in one `DashboardShell`.
- `/dashboard` renders a manager-oriented overview (payments card, or "No venue to manage yet" for everyone else).
- `/venue-admin` renders payment settings and reservation review. The page is not role-gated; it shows "you don't manage a venue yet" to plain players. Its APIs authorize each venue operation.
- `/v1/me/managed-venues` returns active venues for tenant-wide and venue-scoped `OWNER`/`STAFF` memberships.
- `AuthorizationService.assertCanManageVenue` and the payment/reservation services enforce active membership and venue scope.
- Sign-in and Google sign-in default to `/dashboard`. The site footer links "Venue dashboard" to `/dashboard`.

## Design

1. Keep one app, one auth system, one account. Memberships grant workspace access; they do not make the account an exclusive "owner" type.
2. The whole protected dashboard area (`/dashboard`, `/venue-admin`, `/settings`) is for venue/tenant members only. A signed-in user with no active membership never enters it.
3. One server-side access check calls `/v1/me/managed-venues` with the request cookies. No managed venues means redirect to `/bookings`. A 401 means redirect to `/sign-in`. Any other failure rethrows, so a backend outage fails closed and is not treated as "no venues".
4. The check runs in `(protected)/layout.tsx` before the shell renders, and again in each page (`dashboard`, `venue-admin`, `settings`), because layouts alone are not a reliable auth boundary in the App Router.
5. `/dashboard` becomes a redirect to `/venue-admin`. The manager-only overview and its "No venue to manage yet" branch are removed.
6. Players get exactly one account/list page, `/bookings` (My Bookings; the existing `/bookings/confirmed` page stays part of the booking flow), outside the dashboard shell, in the public site layout. `/settings` is member-only until a player area exists. The site footer's "Venue dashboard" link points to `/venue-admin`. Sign-in defaults stay `/dashboard`: a member lands on `/venue-admin`; a non-member is sent to `/bookings`.
7. `/bookings` requires a session (signed out goes to `/sign-in` with a return path). It lists the signed-in player's live reservations from one new endpoint, `GET /v1/me/reservations`, whose user ID comes from the session only. Each row shows venue, courts and times (in the venue's timezone), status and total, and links to the existing `/bookings/confirmed?ref=<reference>` page. The public header shows a visible "My bookings" link to any signed-in user (so it appears on the landing page too), and the account menu repeats it; the account menu shows "Venue workspace" only when the user manages a venue.
8. The endpoint returns a minimal summary: reference, status, venue `{ id, name, slug, timezone }`, items, total, `holdExpiresAt`. It excludes QR URLs, proof fields, Open Play join tokens and other users' data. Live means: `AWAITING_PAYMENT` with `holdExpiresAt` after now (the daily sweep lags, so an unswept expired hold must not appear); `PAYMENT_SUBMITTED` always, until staff act; `CONFIRMED` while its last item's end is after now. Capped at 50: the database returns the 50 most recently created live rows, which are then ordered by earliest item start (Prisma cannot order by an earliest related item). A user with more than 50 live reservations would not see the oldest; this is accepted.
9. The sign-in return path allows exactly `/bookings` in addition to `/venues/...`, for both email and Google sign-in.
10. API authorization on every venue-specific read and write is unchanged. Hiding a route is not an authorization boundary.

## Membership Rules

- Active tenant-wide `OWNER` and `STAFF` memberships grant access to every venue in that tenant.
- Active venue-scoped `STAFF` memberships grant access only to their assigned venue.
- Inactive memberships and memberships for another tenant or venue grant no access.
- The existing platform-admin API override is preserved.

## Roles at a Glance

- **Customers (signed in, no membership):** cannot enter the dashboard; they get My Bookings from the header.
- **Tenant owners and staff (active membership):** enter the dashboard. Today it ships Payments (payment settings, QR, reservation review). Managing courts, venues and bookings beyond payments needs separate owner-onboarding work and is not part of this plan.

## Out of Scope

- A player dashboard, find-booking by reference, cancel/reschedule, or an Open Play overview (future work; see GitHub issue #50).
- Separate player and venue shells, or a player settings page.
- Changing authentication, the membership schema, or payment/review behavior.

## Acceptance Criteria

- A signed-in user with no active membership who opens `/dashboard`, `/venue-admin` or `/settings` is redirected to `/bookings` before any shell or manager UI renders.
- A user with at least one active managed venue opening `/dashboard` lands on `/venue-admin`.
- A player sees only their own live reservations on `/bookings`; an unswept expired hold never appears.
- A backend failure on the membership lookup does not render manager UI and does not redirect as if the user had no venues.
- A venue-scoped staff user cannot read or change another venue through the UI or the API.
- Tenant-wide owner and staff reach every venue in their tenant.
- No fabricated counts, bookings or states are shown.
