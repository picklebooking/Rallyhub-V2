# Venue Dashboard Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the template dashboard shell and the Payments-only landing page with a real venue operator workspace: a day overview (KPIs, payments to verify, court schedule timeline, up next, 7-day revenue) built from real reservation data, with Payments as its own page.

**Architecture:** One new read endpoint, `GET /v1/venues/:venueId/dashboard?date=YYYY-MM-DD`, assembles the day's courts, schedule blocks, KPIs and 7-day revenue from existing `Reservation`/`CourtSchedule` data using pure, unit-tested builders. The web app gets a new `VenueWorkspaceShell` (Court Blue, ink sidebar, venue switcher) used by every route under `(protected)`, an Overview page at `/venue-admin`, and the existing Payments screen moved to `/venue-admin/payments`. The payments queue on the Overview reuses the existing reservations list, confirm and reject hooks.

**Tech Stack:** NestJS, Prisma, `@workspace/shared`, Next.js App Router, TanStack Query, `node:test`, Jest/Supertest.

**Design source (visual reference, sample data):** https://claude.ai/artifact/KXeK3YRVePYwi2grWGtU2X

**Depends on:** the venue-access plan, branch `feat/player-bookings-workspace-access` (the gate in `(protected)/layout.tsx`, `requireVenueWorkspace`, the sidebar without "Overview"). Start only once that branch is merged, or branch from it and say so in the PR.

## Global Constraints

- Real data only. No invented numbers, names, courts, labels or trends; every figure comes from the endpoint or is absent. The artifact is sample data; do not copy its sample content.
- The artifact shows things the data model does not have. Do not build them: indoor/outdoor labels (a `Court` has only `name` and `status`), named maintenance reasons such as "Resurfacing" (use "Maintenance" from `CourtStatus`), time-range maintenance blocks (only whole-court `MAINTENANCE`/`INACTIVE`), a Week/Month toggle, Open Play seat bars, Block time, New booking, Calendar, Courts, Rates and hours, Open Play and Team pages. The sidebar lists only built pages: Overview, Payments, Settings.
- Authorization: the endpoint calls `AuthorizationService.assertCanManageVenue(userId, tenantId, venueId)` like the existing reservation list. Hiding UI is not a boundary.
- One shared slot-blocking rule: schedule blocks must use the same live-status rule as availability and reserve (live `AWAITING_PAYMENT` holds, `PAYMENT_SUBMITTED`, `CONFIRMED`). Reuse it; do not re-spell the conditions.
- Venue timezone: day boundaries, hour columns and labels use `venue.timezone`, never the browser's. Reuse `localParts`/`toInstant`/`weekday` from `apps/api/src/court-book/booking-rules`.
- No new dependencies, no Prisma schema or migration changes.
- Styling: shared tokens only (no raw hex, no palette utilities such as `bg-blue-600`); wrap the workspace in `site-theme` so Court Blue tokens (`ink`, `ink-band`, `ball`, `blue-soft`, `success-soft`, `closed`, `surface-soft`, `line-soft`) apply in light and dark. Weights: 600 for headings, numbers and buttons; 500 for labels and small text; 400 body. No eyebrow labels above headings. Prefer `@workspace/ui` primitives.
- Polling: none, except an optional focus refetch. The dashboard query has `staleTime` of 30 s and `retry: false`.
- Money stays in integer centavos (`centavos`/`formatPrice` in `apps/web/lib/booking/money.ts`); API amounts are strings.
- API specs need `TEST_DATABASE_URL`; if unset, stop and report (a skipped suite is not a pass). Run API specs with `R2_ENABLED=false`.
- Commit explicit paths only; never `git add -A`; never push.

## Definitions (decided here, so no one guesses)

- **Day:** the venue-local calendar date from `date`, default today in the venue timezone, from 00:00 to 24:00 local.
- **Booked item:** a `CourtSchedule` row (one court, one start/end) whose `Reservation` is live per the shared rule.
- **Revenue for a day:** sum of `CourtBooking.totalPrice` for items of `CONFIRMED` reservations whose schedule start falls on that local day. Pending money is not revenue.
- **Bookings today:** count of distinct reservations with at least one item that day, split into `confirmed` and `notYetPaid` (`AWAITING_PAYMENT` + `PAYMENT_SUBMITTED`).
- **Court hours booked / open:** booked = sum of item durations clipped to the open window, over live reservations; open = (open window hours that day) × (courts with status `ACTIVE`). Open window comes from the venue's `weeklyWindows` for that weekday; no window means closed (open = 0, utilization shown as "Closed").
- **Payments to verify:** count of `PAYMENT_SUBMITTED` reservations for the venue (all days); `oldestWaitingMinutes` from the earliest `submittedAt`.
- **Revenue, last 7 days:** the 7 local days ending on `date`, oldest first, each by the revenue definition above.
- **Up next:** derived on the client from the day's schedule blocks that end after now, soonest first, at most 5.

## Review Focus

- Day boundaries across the venue timezone (a 11 PM booking in Manila belongs to that local day, not the UTC one).
- An unswept expired hold must not appear as a block or count toward "not yet paid".
- A reservation with items on two courts or on two different days counts once per day it touches for bookings, and each item counts for its own day's revenue.
- Court in `MAINTENANCE`/`INACTIVE`: shown as unavailable, excluded from open hours.
- Venue with no booking settings or a closed weekday: renders "Closed", no divide-by-zero, no `NaN%`.
- A staff member scoped to venue A requesting venue B's dashboard: 403.
- No courts, or no bookings today: explicit empty states, not blank panels.

## File Map

- Shared: `packages/shared/api/venue-dashboard.d.ts`, export from `packages/shared/index.d.ts`.
- API: `apps/api/src/reservations/venue-dashboard.rules.ts` (+ `.spec.ts`), `venue-dashboard.service.ts`, `venue-dashboard.controller.ts`, `venue-dashboard.http.spec.ts`; additions to the reservations repository and module.
- Web data: `apps/web/lib/api/venue-dashboard.ts`, `apps/web/hooks/venue-admin/use-venue-dashboard.ts`, `apps/web/lib/venue-admin/dashboard-view.ts` (+ `.test.mts`).
- Web shell: `apps/web/components/venue-admin/shell/` (`venue-workspace-shell.tsx`, `venue-sidebar.tsx`, `venue-switcher.tsx`, `use-selected-venue.ts`); edits to `apps/web/app/(protected)/layout.tsx`; delete the template shell parts that become unused (`dashboard-shell.tsx`, `dashboard-sidebar.tsx`, `dashboard-breadcrumbs.ts`, `dashboard-data.ts`, `brand-theme` wiring in the shell only).
- Web pages: `apps/web/app/(protected)/venue-admin/page.tsx` (Overview), `venue-admin/payments/page.tsx` (moved Payments screen).
- Web overview components: `apps/web/components/venue-admin/overview/` (`kpi-strip.tsx`, `payments-queue.tsx`, `court-schedule.tsx`, `up-next.tsx`, `revenue-chart.tsx`, `overview-page.tsx`).

## Task 0: Start clean

- [ ] Confirm the venue-access branch is merged to `main` (or tell the owner you are branching from it). `git switch main && git pull --ff-only`; `git status --short` shows no tracked changes. Stop and report otherwise.
- [ ] `git switch -c feat/venue-dashboard`. Commit this plan first as `docs: add venue dashboard plan`.

## Task 1: Dashboard rules (pure, unit-tested)

**Files:** create `apps/api/src/reservations/venue-dashboard.rules.ts`, `venue-dashboard.rules.spec.ts`.

**Interfaces (produces):**

- `type DashboardItem = { reservationId: string; reference: string; status: ReservationStatus; courtId: string; start: Date; end: Date; price: string; playerName: string | null; holdExpiresAt: Date | null }`.
- `dayWindow(date: LocalDate, timezone: string): { start: Date; end: Date }` — venue-local 00:00 to next 00:00 as instants.
- `isLiveItem(item: DashboardItem, now: Date): boolean` — wraps the existing shared live-status rule (import it; do not duplicate).
- `buildKpis(args: { items: DashboardItem[]; courts: { id: string; status: CourtStatus }[]; window: { startMinute: number; endMinute: number } | null; day: { start: Date; end: Date }; now: Date; pendingSubmittedAt: Date[] }): VenueDashboardKpis`.
- `buildRevenueByDay(items: DashboardItem[], endDate: LocalDate, timezone: string, days: 7): { date: string; revenue: string }[]`.
- `buildCourtBlocks(items, courts, day, now): VenueDashboardCourt[]` — per court, sorted blocks.

- [ ] Write specs first (names and assertions): `dayWindow` for Asia/Manila gives UTC+8 boundaries; an item at 23:30 local belongs to its local day in `buildRevenueByDay`; `isLiveItem` rejects an `AWAITING_PAYMENT` item past `holdExpiresAt`; `buildKpis` counts a two-court reservation once in `bookings.total` but both items in court hours; open hours exclude `MAINTENANCE` courts; closed weekday (`window: null`) returns `utilization: null` and `courtHoursOpen: 0` with no `NaN`; revenue sums only `CONFIRMED`; `pendingSubmittedAt` empty gives `oldestWaitingMinutes: null`.
- [ ] Run `npm run test -w api -- venue-dashboard.rules`; confirm failures.
- [ ] Implement the functions above (money as integer centavos then formatted to 2 decimals as the other API code does).
- [ ] Run the spec; commit as `feat(api): add venue dashboard rules`.

## Task 2: Dashboard endpoint

**Files:** create `packages/shared/api/venue-dashboard.d.ts`; edit `packages/shared/index.d.ts`; create `venue-dashboard.service.ts`, `venue-dashboard.controller.ts`, `venue-dashboard.http.spec.ts`; edit `reservations.repository.ts`, `reservations.module.ts`; extend `HttpFixtures.seedReservation` only if it lacks what the specs need.

**Interfaces (produces):**

```ts
export type VenueDashboardResponse = {
  date: string                       // venue-local YYYY-MM-DD
  timezone: string
  openWindow: { startMinute: number; endMinute: number } | null
  kpis: VenueDashboardKpis
  courts: VenueDashboardCourt[]
  revenueByDay: { date: string; revenue: string }[]   // 7 entries, oldest first
}
export type VenueDashboardKpis = {
  revenue: string
  revenueDeltaPercent: number | null          // vs same weekday last week; null when that day had 0
  bookings: { total: number; confirmed: number; notYetPaid: number }
  courtHoursBooked: number
  courtHoursOpen: number
  utilization: number | null                  // 0..100 or null when closed
  paymentsToVerify: { count: number; oldestWaitingMinutes: number | null }
}
export type VenueDashboardCourt = {
  courtId: string; name: string; status: CourtStatus
  blocks: { reference: string; status: ReservationStatus; start: string; end: string; playerName: string | null }[]
}
```

`GET /v1/venues/:venueId/dashboard` takes optional `date` (`YYYY-MM-DD`, validated by a DTO; invalid or unreal dates return 400; default is today in the venue timezone). It needs a venue-scoped read for courts, booking settings, reservations touching the 7-day window plus the prior same weekday, and `PAYMENT_SUBMITTED` rows. Player names come from `user.name`, never email; a block exposes only `playerName`, never contact data or proof.

- [ ] Add `venue-dashboard.http.spec.ts`: 401 unauthenticated; plain player 403; tenant-wide staff 200; venue-scoped staff of another venue 403; a seeded day returns the expected KPIs, blocks and 7 revenue entries (seed with `fixtures.seedReservation` and a court in `MAINTENANCE`); unswept expired hold absent; an invalid `date` returns 400; no `playerEmail`, `proof`, `qrUrl` or join-token field anywhere in the body.
- [ ] Run with `TEST_DATABASE_URL` and `R2_ENABLED=false`; confirm failures.
- [ ] Add the shared types and export them; add repository queries scoped by `venueId` using explicit `select` projections; service calls Task 1 builders (Prisma stays in the repository); controller uses `@Session()` and the existing authorization check. Register in `ReservationsModule`.
- [ ] Re-run the new spec plus `reservation-payments.http.spec.ts` and `reservations.http.spec.ts`; lint the API (`npm run lint -w api`).
- [ ] Commit as `feat(api): add venue dashboard endpoint`.

## Task 3: Web data layer and view selectors

**Files:** create `apps/web/lib/api/venue-dashboard.ts`, `apps/web/hooks/venue-admin/use-venue-dashboard.ts`, `apps/web/lib/venue-admin/dashboard-view.ts`, `dashboard-view.test.mts`.

**Interfaces (produces):**

- `getVenueDashboard(venueId: string, date?: string): Promise<VenueDashboardResponse>` via `apiClient` (`/v1/venues/${venueId}/dashboard`).
- `useVenueDashboard(venueId: string | undefined, date?: string)`: key `["venue-dashboard", venueId, date ?? "today"]`, `enabled: !!venueId`, `staleTime: 30_000`, `retry: false`. Confirming or rejecting a reservation must invalidate `["venue-dashboard", venueId]` as well as the reservation lists (edit the existing mutations in `use-venue-admin.ts`).
- Pure selectors (import with `.ts` extensions, no `@/` aliases): `timelineColumns(openWindow): { startHour: number; endHour: number; labels: string[] }`; `blockPlacement(block, tz, columns): { startCol: number; endCol: number } | null` (clips to the window, null if outside); `nowFraction(now, tz, columns): number | null`; `upNext(courts, now, limit = 5)`; `statusStyleKey(status): "confirmed" | "submitted" | "unpaid"`; `revenueBars(revenueByDay): { label: string; value: string; heightPct: number }[]` (heights relative to the max, `0` for an all-zero week, no `NaN`).

- [ ] Write `dashboard-view.test.mts`: window 06:00 to 22:00 gives 16 columns and labels; a 06:00–07:00 block is col 0–1; a block straddling the window end is clipped; `nowFraction` is `null` outside the window and between 0 and 1 inside; `upNext` skips ended blocks and orders by start; an all-zero `revenueByDay` yields heights of 0; a window of `null` yields no columns.
- [ ] Run `npm run test -w web`; confirm failures; implement; re-run.
- [ ] `npm run typecheck -w web`, `npm run lint -w web`; commit as `feat(web): add venue dashboard data layer`.

## Task 4: Venue workspace shell, and Payments moved

**Files:** the shell files in the File Map; `apps/web/app/(protected)/layout.tsx`; `venue-admin/page.tsx` (temporary: renders the existing Payments page until Task 5), `venue-admin/payments/page.tsx`; `apps/web/components/venue-admin/venue-admin-nav-item.tsx` (replace by sidebar items); remove the unused template shell files.

**Interfaces:**

- `useSelectedVenue(): { venues: ManagedVenue[]; venue: ManagedVenue | undefined; setVenueId(id: string): void; isPending: boolean }` — the selected venue lives in the `?venue=<id>` search param, falling back to the first managed venue; invalid ids fall back too. Built on `useManagedVenues()`.
- Sidebar items: Overview (`/venue-admin`), Payments (`/venue-admin/payments`, with a count badge from the dashboard query's `paymentsToVerify.count` for the selected venue; no badge at 0), Settings (`/settings`). Active state by pathname. The switcher is a `Select`/dropdown showing the venue name; with one venue it is a plain label.

- [ ] Add `useSelectedVenue` tests only if logic is extracted to a pure helper (`resolveVenueId(venues, requestedId)`); test: unknown id falls back, empty list returns undefined.
- [ ] Build `VenueWorkspaceShell` with `site-theme`, the ink sidebar from the artifact (logo, venue switcher, nav, account footer using `AccountMenu`), a content area with a skip link, and a mobile layout where the sidebar becomes a top bar with a menu button (the artifact stacks it; match the app's existing `Sidebar` primitive behavior if it already handles this, otherwise use a `Sheet`). Remove the breadcrumb bar, the appearance customizer entry points in the shell, and every template-only element.
- [ ] `(protected)/layout.tsx` keeps its current-user lookup and `requireVenueWorkspace()` gate, then renders the new shell; drop `BrandThemeProvider` from this layout only if nothing under `(protected)` still reads it (check `/settings` appearance section; if it needs it, keep the provider and note the follow-up).
- [ ] Move the existing Payments content to `venue-admin/payments/page.tsx` (it keeps calling `requireVenueWorkspace()`); keep behavior, switch it to `useSelectedVenue()` in place of its local selector. Until Task 5 replaces it, `/venue-admin` redirects to `/venue-admin/payments`, so nothing is broken between commits.
- [ ] Run typecheck, lint, tests; confirm `/settings` still renders inside the new shell.
- [ ] Commit as `feat(web): add venue workspace shell`.

## Task 5: Overview page

**Files:** the overview components in the File Map; `apps/web/app/(protected)/venue-admin/page.tsx`.

Build in this order, one commit each (`feat(web): add venue overview kpis and payments queue`, `feat(web): add court schedule timeline`, `feat(web): add up next and revenue chart`):

- [ ] **KPI strip and payments queue.** Header: venue-local date (`Saturday, 29 November`) and venue name; previous/next day buttons and a "Today" button that set `?date=`; no Week/Month, no Block time, no New booking. KPI strip per the artifact: revenue (delta line only when `revenueDeltaPercent !== null`), bookings (`confirmed · not yet paid`), court hours booked of open with a `role="img"` bar (renders "Closed" when `utilization` is null), payments to verify with oldest waiting (hide the line when null). Payments queue reuses `useVenueReservations(venueId, "PAYMENT_SUBMITTED")` and the existing `ReservationReviewDialog`/confirm/reject mutations; each row shows player name, court(s) and time in venue tz, total, proof (receipt or reference), time waiting; "Confirm" and "Reject" keep their current confirm dialog and error handling. Empty state: "Nothing to verify." Loading skeletons and a retryable error for both the dashboard query and the queue.
- [ ] **Court schedule timeline.** Use `timelineColumns`, `blockPlacement` and `nowFraction`. A court row per court; `MAINTENANCE`/`INACTIVE` courts render the hatched "Maintenance"/"Unavailable" bar across the open window. Blocks use `statusStyleKey` for confirmed, submitted and unpaid styles (tokens, plus a non-color cue: submitted gets a dashed border, unpaid a "Unpaid" text suffix when the block is wide enough) and expose full details in an accessible name (`aria-label`: player, time range, status). Horizontal scroll container with a minimum width; the "now" line only when `nowFraction` is non-null and the day is today. Empty states: no courts ("Add courts to see your schedule"), closed day ("Closed today"), no bookings ("No bookings yet today") while still drawing the empty grid.
- [ ] **Up next and revenue chart.** `upNext` list (time, player, court, status pill); 7 bars from `revenueBars`, today highlighted, each bar labeled for screen readers (`<title>`/aria-label: "Sat 29 Nov, ₱14,200"), amounts via `formatPrice`; hide the chart's trend language entirely, the numbers are enough. No Open Play panel.
- [ ] Run `npm run test -w web`, `npm run typecheck -w web`, `npm run lint -w web` after each commit.

## Task 6: Seed data and verification

- [ ] **Owner action (ask first):** extend the dev-only, idempotent `npm run db:seed -w api` with a day of sample reservations for The Baseline Club (a mix of `CONFIRMED`, `PAYMENT_SUBMITTED`, live `AWAITING_PAYMENT`, a `MAINTENANCE` court) so the dashboard can be reviewed locally. Seed code only; do not run it, the owner runs it.
- [ ] API: `npm run test -w api -- venue-dashboard reservation-payments reservations.http me.http` with `TEST_DATABASE_URL` and `R2_ENABLED=false`. Web: `npm run test -w web`, `npm run typecheck -w web`, `npm run lint -w web`.
- [ ] `lsof -i :3000 -i :3001` first; run `npm run build -w web` only when the owner's dev servers are stopped, never kill them; otherwise report it was not run.
- [ ] Manual check with a staff account, light and dark, desktop and phone width (390 px): sidebar collapse, venue switcher with two venues, day navigation, confirm and reject from the queue updates the KPI strip and the timeline without a reload, venue-scoped staff sees only their venue, a plain player is still redirected to `/bookings`, an empty venue shows the empty states, stopping the API shows the retryable error.
- [ ] Commit the seed as `chore(api): seed a sample day for the venue dashboard`.

## Review Acceptance Checklist

- [ ] Every number on the Overview traces to the endpoint; none are hard-coded or placeholder.
- [ ] Nothing from the artifact's data-less features is present (indoor/outdoor, named maintenance reasons, Week/Month, Block time, New booking, Calendar, Courts, Rates and hours, Open Play, Team).
- [ ] Venue-scoped staff gets 403 for another venue's dashboard; plain players are redirected.
- [ ] Day boundaries and labels use the venue timezone.
- [ ] Expired unswept holds never appear; revenue counts only `CONFIRMED`.
- [ ] No `NaN`, divide-by-zero or blank panel in closed, empty or error states.
- [ ] Light and dark mode both work; tokens only; weights limited to 400/500/600.
- [ ] Confirming or rejecting a payment refreshes the dashboard.
- [ ] `/settings` and the Payments screen still work inside the new shell.
