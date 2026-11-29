# Venue Workspace Access and My Bookings Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Restrict the dashboard area (`/dashboard`, `/venue-admin`, `/settings`) to users with an active venue membership, and give players one page, My Bookings (`/bookings`).

**Architecture:** A new `GET /v1/me/reservations` endpoint feeds a plain `/bookings` page in the public site layout. A cached server helper reads `/v1/me/managed-venues`; `(protected)/layout.tsx` and each protected page call it and redirect non-members to `/bookings`. API per-venue authorization is unchanged and remains the real boundary. Tasks are ordered so no redirect points at a page that does not exist yet.

**Tech Stack:** Next.js App Router (server components, `redirect`, React `cache`), TanStack Query, `serverApiClient`, NestJS, Prisma, `@workspace/shared`, `node:test`, Jest/Supertest.

**Spec:** `docs/superpowers/specs/2026-11-29-player-venue-workspaces-design.md`

## Global Constraints

- Keep one Next.js app and one account.
- Active tenant-wide `OWNER`/`STAFF` covers all venues in that tenant; venue-scoped `STAFF` covers only its venue.
- Client navigation and route layouts are not API security boundaries; API authorization is not weakened.
- No new dependencies, no Prisma schema or migration changes. The only new API route is `GET /v1/me/reservations`.
- The player ID comes from the session; the endpoint accepts no user ID.
- Redirect targets from any dashboard route: no managed venues -> `/bookings`; 401 -> `/sign-in`; other lookup failures rethrow (fail closed). `/bookings` itself sends a signed-out user to `/sign-in` with a return path.
- `redirect()` throws `NEXT_REDIRECT`; never call it inside a `try/catch`.
- Players never enter the dashboard shell. `/settings` is member-only. The sidebar's "Overview" item is removed; members see Payments (`VenueAdminNavItem`) and Settings.
- Show only real data on `/bookings`: explicit loading, retryable error and empty states; no fabricated bookings. Format times with `venue.timezone`.
- API specs need `TEST_DATABASE_URL`. If it is unset, stop and report; a skipped suite is not a pass.

## Review Focus

- Expired but unswept `AWAITING_PAYMENT` hold: must not appear on `/bookings`.
- `PAYMENT_SUBMITTED` after its slot start: stays visible until staff act.
- User A never sees user B's reservations; no QR URL, proof field or join token in the response.
- Plain player opens `/dashboard`, `/venue-admin` or `/settings` directly: redirected to `/bookings`, no shell or manager markup in the response.
- Backend outage or 5xx on the managed-venues lookup: error, not a redirect and not manager UI. Expired session (401): `/sign-in`.
- Venue-scoped staff requesting a same-tenant other venue's route: 403. Inactive and other-tenant memberships: no access.
- Sign out then sign in as another user in the same tab: no previous user's bookings (clear the query cache on sign-out).

## File Map

- Shared and API: `packages/shared/api/reservations.d.ts`, `packages/shared/index.d.ts`; `apps/api/src/me/me.controller.ts`, `me.service.ts`, `me.module.ts`; reservations repository/module; `apps/api/src/me/me.http.spec.ts`; a seeding fixture for reservations.
- Web, My Bookings: `apps/web/app/(site)/bookings/page.tsx` (list; the existing `bookings/confirmed` stays), `apps/web/lib/api/my-reservations.ts`, `apps/web/hooks/reservations/use-my-reservations.ts`, `apps/web/components/site/booking/my-bookings-page.tsx`, `apps/web/lib/bookings/my-bookings-view.ts` and `.test.mts`.
- Web, access: `apps/web/lib/auth/workspace-access.ts`, `workspace-access.test.mts`, `workspace-access.server.ts`; `apps/web/app/(protected)/layout.tsx` and the `page.tsx` of `dashboard`, `venue-admin`, `settings`.
- Web, small edits: `apps/web/components/auth/account-menu.tsx`, `apps/web/components/site/shell/site-header.tsx`, `apps/web/components/site/shell/site-footer.tsx`, `apps/web/components/venue-admin/venue-admin-page.tsx`, `dashboard-data.ts`, `dashboard-breadcrumbs.ts`; delete `dashboard-overview.tsx`.
- API spec addition: `apps/api/src/reservations/reservation-payments.http.spec.ts`.

## Task 0: Start from a clean `main`

- [ ] `git switch main && git pull --ff-only`; confirm `git status --short` shows no tracked changes (untracked docs may remain). Stop and report if it does not.
- [ ] Create the feature branch with `git switch -c <name>`. Commit only explicit paths this plan creates or edits; never `git add -A` or `git commit -a`; never push.
- [ ] Commit this spec and plan first, as `docs: add venue workspace access and my bookings plan`.

## Task 1: Current-user reservations endpoint

**Files:** shared reservation types; `apps/api/src/me/*`; reservations module/repository; `me.http.spec.ts`; a reservation seeding fixture.

**Interfaces:**

- `PlayerReservationSummary = { reference, status, venue: { id, name, slug, timezone }, items: ReservationItem[], total: string, holdExpiresAt: string | null }`; `MyReservationsResponse = { reservations: PlayerReservationSummary[] }`; both exported from `packages/shared/index.d.ts`.
- `GET /v1/me/reservations` (session only; no user ID parameter) returns the live reservations defined in the spec: `AWAITING_PAYMENT` with `holdExpiresAt > now`; `PAYMENT_SUBMITTED` always; `CONFIRMED` while its last item's end is after now. At most 50, sorted by earliest item start, then reservation ID.
- Repository filters live rows in `where` (for `CONFIRMED`, `schedules: { some: { dateTimeVacant: { gt: now } } }`), scopes by `userId`, orders by `createdAt desc, id desc` and takes 50 in the database, so the read is bounded. Prisma cannot order by the earliest related item, so the service then sorts those rows in memory by earliest item start, then reference. The API and web selector use the same reference tie-breaker. Accepted trade-off: a user with more than 50 live reservations sees the 50 most recently created; document this in a code comment. Mapping through `toReservationResponse` and down to the summary happens in the service. Do not query Prisma from the controller.
- Specs cannot create these rows through HTTP (reservation creation is rate-limited and cannot book past slots). Add a fixture helper, e.g. `seedReservation({ userId, status, holdExpiresAt, start, end, ... })`, that inserts the `Reservation`, its `CourtBooking` and its `CourtSchedule` rows directly (`toReservationResponse` throws without a schedule row).

- [ ] Add the seeding fixture and the HTTP specs: 401 unauthenticated; user A sees only user A's reservations; an unswept expired `AWAITING_PAYMENT` hold is excluded; a post-start `PAYMENT_SUBMITTED` is kept; an ended `CONFIRMED` is excluded; `CANCELLED` (including one with a `rejectionReason`, since staff rejections become `CANCELLED`) and `EXPIRED` are excluded; 51 live rows return 50 (the 50 most recently created), sorted by earliest item start then reference; the response body contains no `qrUrl`, `proof` or `openPlay` fields.
- [ ] Run `test -n "$TEST_DATABASE_URL" || { echo "TEST_DATABASE_URL unset: stop and report"; exit 1; }` then `npm run test -w api -- me.http.spec.ts`; confirm the new specs fail for the missing route.
- [ ] Add the shared types, repository query, service method and controller route (`@Session()`). Export only the needed provider from the reservations module and import it into `MeModule`; confirm no module cycle.
- [ ] Re-run `me.http.spec.ts`, `reservations.http.spec.ts` and `reservation-payments.http.spec.ts`.
- [ ] Commit as `feat(api): add current-user reservations endpoint`.

## Task 2: My Bookings page

**Files:** `apps/web/lib/auth/safe-return-to.ts`, `safe-return-to.test.mts`, `google-oauth.test.mts`; the web files listed under "Web, My Bookings" plus `apps/web/components/auth/account-menu.tsx` and `apps/web/components/site/shell/site-header.tsx`.

**Interfaces:**

- `getMyReservations(): Promise<MyReservationsResponse>` calls `GET /v1/me/reservations` through `apiClient`.
- `useMyReservations()` uses TanStack Query, `retry: false`, no polling, key `['my-reservations']`.
- Pure selector in `lib/bookings/my-bookings-view.ts` (imported in tests with `.ts` extensions and no `@/` aliases): sorts by earliest item start, then reference; keeps `PAYMENT_SUBMITTED` regardless of start time.

- [ ] Write `my-bookings-view.test.mts`: mixed statuses, multiple items, same-time stable order, empty array, post-start `PAYMENT_SUBMITTED` kept. Run `npm run test -w web`; confirm it fails.
- [ ] Implement the wrapper, hook and selector; run `npm run test -w web`.
- [ ] `safeReturnTo` currently accepts only `/venues/...`, and `startGoogleSignIn` uses it, so a return to `/bookings` would be dropped. Extend it to also accept exactly `/bookings` (no sub-paths, no query, no traversal tricks) and keep every existing rejection rule. Add tests in `safe-return-to.test.mts` (accepts `/bookings`; rejects `/bookings?x=1`, `/bookings/x`, `/bookings//evil`, encoded traversal, `//evil.com`) and `google-oauth.test.mts` (Google callback URL is `/bookings` when returnTo is `/bookings`). Confirm the email sign-in form (`auth-form.tsx`) honors it through the same helper.
- [ ] `app/(site)/bookings/page.tsx` renders `MyBookingsPage`, which renders the site header and footer itself, the same way `booking-confirmed-page.tsx` does (the `(site)` layout is only a wrapper). A signed-out visitor is sent to `/sign-in?returnTo=/bookings`. Each row shows venue, courts, times in `venue.timezone`, status, total, and links to `/bookings/confirmed?ref=<reference>`. Explicit loading, retryable error, and an empty state linking to `/venues`.
- [ ] `site-header.tsx` (both header variants, desktop and mobile menu): when a session exists, show a visible "My bookings" link to `/bookings`, next to the account menu; signed-out visitors keep "Sign in" only. Mark it active on `/bookings`. The homepage uses the same header, so the link appears on the lander too.
- [ ] `AccountMenu`: also add a "My bookings" item (`/bookings`); call `queryClient.clear()` after `authClient.signOut()` resolves, before navigating. Keep the component's other behavior; it is also used in the public header.
- [ ] Run `npm run typecheck -w web`, `npm run lint -w web`, `npm run test -w web`.
- [ ] Commit as `feat(web): add my bookings page`.

## Task 3: Workspace access helpers

**Files:** create `apps/web/lib/auth/workspace-access.ts`, `workspace-access.test.mts`, `workspace-access.server.ts`.

**Interfaces:**

- `hasManagedVenues(venues: ReadonlyArray<unknown> | null | undefined): boolean` in `workspace-access.ts`: empty, null or undefined is false; any entry is true. No imports from `next/*` or `server-only`.
- `workspace-access.server.ts` (starts with `import "server-only"`):
  - `getManagedVenuesServer(): Promise<ManagedVenuesResponse["venues"]>`, wrapped in React `cache`. Forwards the request cookies to `GET /v1/me/managed-venues` with `serverApiClient`. Returns the list; signals a 401 distinctly so callers can redirect; rethrows any other error.
  - `requireVenueWorkspace(): Promise<ManagedVenuesResponse["venues"]>`: on 401 `redirect("/sign-in")`; when `hasManagedVenues` is false `redirect("/bookings")`; otherwise returns the venues. The `redirect()` calls sit outside any `try/catch`.

- [ ] Write `workspace-access.test.mts`: empty array, `undefined` and `null` deny; one and several venues allow. Run `npm run test -w web`; confirm it fails.
- [ ] Implement the two files.
- [ ] Run `npm run test -w web`, `npm run typecheck -w web`, `npm run lint -w web`.
- [ ] Commit as `feat(web): add venue workspace access helpers`.

## Task 4: Gate the dashboard area and replace `/dashboard`

**Files:** `apps/web/app/(protected)/layout.tsx`, `dashboard/page.tsx`, `venue-admin/page.tsx`, `settings/page.tsx`; `site-footer.tsx`; `venue-admin-page.tsx`; `dashboard-data.ts`, `dashboard-breadcrumbs.ts`; delete `dashboard-overview.tsx`; `AccountMenu` (Venue workspace item).

- [ ] Next 16 note: the layout check covers the first render and the page checks cover client navigations, where layouts persist. `cache` only dedupes within one server render; do not add any persistent or `use cache` caching around membership. If Cache Components is ever enabled in `next.config`, revisit this auth read.
- [ ] `(protected)/layout.tsx`: keep the current-user lookup and providers; after the user resolves, `await requireVenueWorkspace()` before rendering `DashboardShell`. Keep the existing `redirect("/sign-in")` for a failed user lookup.
- [ ] `venue-admin/page.tsx` and `settings/page.tsx`: each awaits `requireVenueWorkspace()` (cached) before rendering. `dashboard/page.tsx` awaits it, then `redirect("/venue-admin")`.
- [ ] Delete `dashboard-overview.tsx` and the "No venue to manage yet" branch; do not duplicate payment verification UI anywhere.
- [ ] Footer: change the "Venue dashboard" link from `/dashboard` to `/venue-admin`.
- [ ] `VenueAdminPage` renders its own `<main>` inside the shell's `<main>`; use a `div` instead.
- [ ] Remove the "Overview" entry from `dashboardNavItems` and any breadcrumb mapping so nothing links to `/dashboard`; keep Settings. Confirm nothing imports the removed component.
- [ ] `AccountMenu`: show a "Venue workspace" item (`/venue-admin`) only when the user manages a venue, using the existing managed-venues hook; render nothing extra while it loads or on error.
- [ ] Run `npm run typecheck -w web` and `npm run lint -w web`.
- [ ] Commit as `fix(web): restrict the dashboard area to venue members`.

## Task 5: Prove access rules and verify

**Files:** `apps/api/src/reservations/reservation-payments.http.spec.ts`; no product code.

`me.http.spec.ts` already covers tenant owner/staff, venue-scoped staff, inactive membership and plain player. The existing `foreignStaff` 403 test is cross-tenant only.

- [ ] Add a characterization test (passes on first run; enforcement already exists): a venue-scoped `STAFF` member of venue A in tenant T requests a venue-B (same tenant) payment-settings route and a reservation-review route and gets 403.
- [ ] Run `test -n "$TEST_DATABASE_URL" || { echo "TEST_DATABASE_URL unset: stop and report"; exit 1; }` then `npm run test -w api -- me.http.spec.ts reservation-payments.http.spec.ts`. All pass.
- [ ] Run `npm run test -w web`, `npm run typecheck -w web`, `npm run lint -w web`.
- [ ] Run `lsof -i :3000 -i :3001` first and run `npm run build -w web` only when the owner's dev servers are stopped; never kill them. If they are running, report that the build was not run.
- [ ] Manual check with a plain player, a tenant-wide owner/staff, and a venue-scoped staff account, at desktop and phone width: the plain player is redirected from `/dashboard`, `/venue-admin` and `/settings` to `/bookings` with no shell or manager UI flashing, and sees only their own bookings there; managers reach `/venue-admin` from `/dashboard`; a signed-out request to a dashboard route goes to `/sign-in`, and to `/bookings` goes to `/sign-in` with a return path; stopping the API shows an error, not a redirect; sign out as one user and sign in as another in the same tab and confirm `/bookings` shows only the second user's reservations with no flash of the first user's.
- [ ] Commit as `test(api): cover same-tenant venue-scoped staff denial`.

## Review Acceptance Checklist

- [ ] A player sees only their own live reservations on `/bookings`; an expired unswept hold never appears; no QR, proof or join-token data in the response.
- [ ] Plain player is redirected from `/dashboard`, `/venue-admin` and `/settings` to `/bookings` before any shell renders.
- [ ] Tenant-wide owner/staff can access all venues in the tenant; venue-scoped staff only their venue, including direct API requests.
- [ ] `/dashboard` redirects members to `/venue-admin`.
- [ ] A lookup failure other than 401 fails closed.
- [ ] Footer "Venue dashboard" points at `/venue-admin`; the sidebar has no Overview item; `/settings` is member-only.
- [ ] Signing out clears cached bookings.
