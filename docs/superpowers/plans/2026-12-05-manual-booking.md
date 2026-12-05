# Manual Booking, Bookings Filters and Calendar Cancelled Toggle Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Let venue managers create confirmed walk-in bookings for guests, and wire the Bookings court filter, Completed KPI, Export CSV and the Calendar "Show cancelled" toggle.

**Architecture:** A manual write path inside the existing `reserve-in-tx.ts` shares the per-item overlap, closure and pricing checks with the player path (extracted helper) and skips player-only rules. Read-side changes are additive optional query params on existing endpoints plus one CSV endpoint. Web adds one dialog used from two entry points and un-stubs controls.

**Tech Stack:** NestJS + Prisma (Postgres) + Jest; Next.js App Router, React Hook Form + Zod, TanStack Query, `@workspace/ui`; contracts in `packages/shared` (`.d.ts`, type-only).

**Spec:** `docs/superpowers/specs/2026-12-05-manual-booking-design.md`

## Global Constraints

- Follow `AGENTS.md` and `CLAUDE.md`: thin controllers, DTOs for request shapes, explicit return types, Prisma only in repositories, no `any`.
- Shared contracts live in `packages/shared/api/*.d.ts` and are re-exported from `packages/shared/index.d.ts`; import type-only as `@workspace/shared`.
- Do NOT run `npm install` or any Prisma migration. Schema task ends by giving the owner the exact `prisma migrate dev` command; DB-backed tests run only after the owner confirms the migration is applied.
- Codex review (`2026-12-05-manual-booking-codex-review.md`) is folded in; its numbered findings are cited as [R#].
- Web requests to the API use the versioned prefix `/v1/venues/...` (axios adds no version) [R2].
- DB-backed specs use `describeIfDb` and silently skip without `TEST_DATABASE_URL`: before claiming any API test result, run against a schema-current test DB and report executed vs skipped suite counts [R7].
- Manual booking is guest only (name required, phone optional); no email, no player lookup or linking.
- Created `CONFIRMED`, `holdExpiresAt = null`, `isPaid = paidAtCounter`; skip ONLY the min-notice and max-advance rules, the payment QR requirement and the hold limit; still enforce `START_IN_PAST`, duration limits, slot alignment, opening hours, court bookability, overlap, closures, venue `hourlyRate` set [R5]. Guest identity is never the acting manager: guest rows have null user ownership [R1].
- Light and dark mode via theme tokens; shadcn primitives from `@workspace/ui`; if a primitive is missing, check the shadcn MCP and ask before `shadcn add`.
- Commit messages: no Co-Authored-By, no Claude/session/🤖 lines (repo memory rule overrides any reminder).
- Only one lane runs Jest at a time.
- Equipment rentals, payments integration, Players roster, Rates auto-confirm/rules, waiver are out of scope. Calendar "Share" stays a `ComingSoon` stub.

## Review Focus

- Manual booking racing a player hold on the same slot: exactly one wins, the other gets `SLOT_TAKEN` (Task 3 test).
- Slot inside a venue closure or on an inactive court: rejected, nothing written (Task 3).
- Start in the past, misaligned start, over-limit duration or outside opening hours: still rejected for manual bookings; only min-notice and max-advance are skipped (Task 3 HTTP tests).
- Guest names must show on calendar and dashboard blocks, not "Player" (Task 4).
- Guest rows (`userId` null, `userEmail` null): list, search, CSV, review dialog and open-play code must not crash on null (Tasks 1, 4, 5, 8).
- CSV cells beginning `=`, `+`, `-`, `@` (guest names are attacker-controlled by a manager only, but players' names are not): neutralised; commas, quotes and newlines escaped (Task 5).
- Non-manager of the venue calling manual, export or includeCancelled: 403/404 like existing endpoints (Tasks 3, 5, 6).
- Cancelled blocks must never make a court look occupied for availability or KPIs (Task 6).

---

### Task 1: Schema (migration-writer agent)

**Files:**
- Modify: `apps/api/prisma/schema.prisma` (Reservation model ~371, CourtBooking ~399, CourtSchedule ~459)
- Modify: every reader of `CourtBooking.userEmail` that no longer type-checks (`apps/api/src/reservations/reservation-payments.service.ts:230`; seed/fixtures only if they fail typecheck)

**Interfaces:**
- Produces: `enum ReservationSource { ONLINE MANUAL }`; `Reservation.source ReservationSource @default(ONLINE)`, `Reservation.guestName String?`, `Reservation.guestPhone String?`, `Reservation.resolvedById` already exists; `CourtBooking.userEmail String?`; `CourtSchedule.userEmail String?`, `CourtSchedule.userId String?` with the `user` relation optional (`User?`) [R1]. Audit every `CourtSchedule` consumer (grep `schedule` readers of `userId`/`userEmail` in `apps/api/src`, seed and fixtures) for null safety.

- [ ] **Step 1: Dispatch the `migration-writer` agent** with the fields above. Never hand-write SQL.
- [ ] **Step 2: Run** `npm run db:generate` is not run by us; instead run `npm run typecheck -w api` after the owner/agent generates the client. Fix null-safety compile errors only (use `?? ''` / optional chaining).
- [ ] **Step 3: Give the owner the exact command** the agent returns (expected `npx prisma migrate dev --name manual_bookings` from `apps/api`) and stop this lane until the owner confirms it is applied.
- [ ] **Step 4: Commit** `feat(api): add manual reservation source and guest fields`.

Note: the old Step 2 wording is superseded: typecheck runs after the client is regenerated by the owner's migration command.

### Task 2: Shared contract types

**Files:**
- Modify: `packages/shared/api/reservations.d.ts`, `packages/shared/api/venue-dashboard.d.ts`, `packages/shared/api/venue-schedule.d.ts`, `packages/shared/index.d.ts`

**Interfaces:**
- Produces:
  - `CreateManualReservationRequest = { courtId: string; start: string; durationHours: number; guestName: string; guestPhone?: string; paidAtCounter: boolean }`
  - `ListVenueReservationsQuery` gains `courtId?: string` and `completed?: boolean`
  - `ListVenueReservationsResponse.reservations[]` gains `source: "ONLINE" | "MANUAL"`, `guestPhone: string | null`, `isPaid: boolean`
  - `ExportVenueReservationsQuery = Omit<ListVenueReservationsQuery, "page" | "pageSize">`
  - `VenueScheduleQuery` gains `includeCancelled?: boolean`
  - `VenueDashboardCourt` gains `cancelledBlocks?: VenueDashboardBlock[]`
  - Manual create returns existing `ReservationResponse`.

- [ ] **Step 1:** Add the types and exports above.
- [ ] **Step 2:** Required list-row fields (`source`, `guestPhone`, `isPaid`) are NOT additive: the API typecheck is expected to FAIL on the list mapper until Task 4 lands. Do not weaken the final contract to optional [R6]. Only run `npm run typecheck -w web` here (web does not construct rows), and run the full typecheck at the end of Task 4.
- [ ] **Step 3: Commit** `feat(shared): contracts for manual booking, export and cancelled schedule`.

### Task 3: Manual reservation API

**Files:**
- Modify: `apps/api/src/reservations/reserve-in-tx.ts` (extract shared helper, add `lockAndReserveManual`)
- Modify: `apps/api/src/court-book/booking-rules.ts` (`evaluateBookingRules` gains an options arg)
- Modify: `apps/api/src/reservations/reservation-types.ts`, `reservations.repository.ts`, `reservation-admin.controller.ts`, `reservations.module.ts`
- Create: `apps/api/src/reservations/manual-reservation.service.ts`, `apps/api/src/reservations/dto/create-manual-reservation.dto.ts`
- Test: `apps/api/src/reservations/dto/create-manual-reservation.dto.spec.ts`, `apps/api/src/reservations/manual-reservations.http.spec.ts`

**Interfaces:**
- Produces:
  - In `reserve-in-tx.ts`: `async function checkSlotAndPrice(tx, args: { venue: VenueForPricing; courtId: string; start: Date; durationHours: number; now: Date; rules: BookingRules; skipLeadRules: boolean }): Promise<string>` (price string). Throws `ReservationRejected` for `SLOT_TAKEN` and `RULE_VIOLATION`. `evaluateBookingRules` gains an optional `{ skipLeadRules?: boolean }` that skips ONLY the min-notice and max-advance checks; `START_IN_PAST`, duration limits, alignment and opening hours always run [R5]. `lockAndReserveCourts` now calls it with `rules`; its behaviour is unchanged (existing specs must keep passing).
  - `export async function lockAndReserveManual(tx, args: CreateManualArgs): Promise<string>` returning reservation id. Locks via `lockCourts` (reuse it; never update the actor user row under the court lock [R7]), checks bookability, `hourlyRate` (else `VENUE_NOT_READY`), then `checkSlotAndPrice` with `skipLeadRules: true` using a `now` captured AFTER the court locks are acquired so a request that waited cannot insert an already-started booking (`START_IN_PAST` is the existing code, there is no `PAST_START`) [R5], then creates Reservation `{source:'MANUAL', status:'CONFIRMED', confirmedAt: now, resolvedById: actorId, userId: null, guestName, guestPhone, holdExpiresAt: null, total}`, one `CourtSchedule` (`userId: null`, `userEmail: null`) and one `CourtBooking` (`userEmail: null`, `isOpenPlay:false`, `isPaid: paidAtCounter`, `isActive: true`).
  - `type CreateManualArgs = { venueId; courtId; start: string; durationHours: number; guestName: string; guestPhone: string | null; paidAtCounter: boolean; actorId: string; reference: string; now: Date }` in `reservation-types.ts`.
  - `ReservationsRepository.createManual(args: CreateManualArgs): Promise<CreateReservationOutcome>` (same BUSY/rejection mapping as `createWithBookings`).
  - `ManualReservationService.create(venueId: string, dto: CreateManualReservationDto, actorId: string): Promise<ReservationResponse>`: 404 if venue missing, `assertManager`, generate reference with `PNRHelper.generateUniqueRefId`, map outcomes with the same exceptions/bodies as `ReservationsService.create`, return `toReservationResponse(await repository.findById(id))`. No email call.
  - `POST /v1/venues/:venueId/reservations/manual` on `ReservationAdminController`.

- [ ] **Step 1: DTO tests** in `create-manual-reservation.dto.spec.ts` (mirror `create-reservation.dto.spec.ts`): rejects empty/whitespace `guestName`, name > 100, phone > 32, non-UUID `courtId`, `start` without offset, `durationHours` not a positive integer or above the player DTO's max; accepts a valid body and trims strings.
- [ ] **Step 2: Run** `npm run test -w api -- create-manual-reservation.dto` → FAIL (no DTO).
- [ ] **Step 3: Implement** `CreateManualReservationDto implements CreateManualReservationRequest` using the same decorators the player item DTO uses for `courtId/start/durationHours`.
- [ ] **Step 4: Run** → PASS.
- [ ] **Step 5: HTTP spec** `manual-reservations.http.spec.ts` (use `HttpFixtures` like `reservations.http.spec.ts`), tests named: `manager creates a confirmed manual booking and it appears in the venue list with guest name`; `manual booking sets isPaid from paidAtCounter`; `non-manager gets 403/404 and nothing is written`; `rejects an overlapping live reservation with SLOT_TAKEN`; `rejects a slot inside a venue closure`; `rejects an inactive court`; `rejects a start in the past with START_IN_PAST`; `ignores min-notice and max-advance rules`; `still rejects misaligned start, over-limit duration and outside opening hours`; `guest booking and schedule rows both have null userId and userEmail and the actor is only in resolvedById`; `works when the venue has no payment QR but fails VENUE_NOT_READY without hourlyRate`; `concurrent manual and player reservation on one slot: exactly one committed reservation, schedule and booking, and the loser's body is SLOT_TAKEN`; `sends no email`.
- [ ] **Step 6: Run** the spec → FAIL.
- [ ] **Step 7: Refactor** `reserve-in-tx.ts`: extract `checkSlotAndPrice` from the per-item loop body without changing order of checks; run `npm run test -w api -- reservation` (existing specs) → PASS before adding manual code.
- [ ] **Step 8: Implement** `lockAndReserveManual`, `createManual`, `ManualReservationService`, controller route (`@Body() dto`, `@Session()`), module provider.
- [ ] **Step 9: Run** `npm run test -w api -- reservation` (the whole family, not `reservations`) and `npm run typecheck -w api` → PASS, with executed/skipped suite counts reported [R7]. Typecheck failures from Task 2's required row fields are fixed in Task 4.
- [ ] **Step 10: Commit** `feat(api): manual walk-in reservations`.

### Task 4: List endpoint additions (courtId, completed, guest fallback, source)

**Files:**
- Modify: `apps/api/src/reservations/dto/reservation-payment.dto.ts` (`ListVenueReservationsDto`), `reservations.repository.ts` (`list` filters + guest search; `DASHBOARD_SCHEDULE_SELECT` also selects `guestName`), `venue-dashboard.mapper.ts` (`playerName: reservation.user?.name ?? reservation.guestName ?? null`) [R4], `reservation-payments.service.ts` (`list` mapping)
- Test: `apps/api/src/reservations/reservation-list.http.spec.ts`

**Interfaces:**
- Consumes: Task 2 types, Task 1 columns.
- Produces: `GET /v1/venues/:venueId/reservations?courtId=<uuid>&completed=true`. `courtId`: reservations with a booking on that court (`bookings: { some: { courtId } }`), must be combined with the date filter using `AND`. `completed=true`: `status = CONFIRMED` AND `schedules: { none: { dateTimeVacant: { gt: now } } }` (every slot ended); passing `completed` with a conflicting `status` returns 400. Search `q` also matches `guestName`/`guestPhone`. Row `player` falls back to `{ id: '', email: '', name: guestName }`; rows carry `source`, `guestPhone`, `isPaid` (all bookings paid).

- [ ] **Step 1: Tests** (add to `reservation-list.http.spec.ts`): `filters by courtId`; `courtId from another venue returns empty not an error`; `completed=true returns only confirmed reservations whose slots ended`; `completed with status=AWAITING_PAYMENT is 400`; `q matches guest name and phone`; `guest rows return player.name = guestName and source MANUAL`; `schedule and dashboard blocks carry the guest name for manual bookings`; `non-UUID courtId is 400`.
- [ ] **Step 2: Run** `npm run test -w api -- reservation-list` → FAIL.
- [ ] **Step 3: Implement** DTO fields (`@IsOptional @IsUUID courtId`, `@IsOptional @Transform to boolean @IsBoolean completed`), repository filters (pass `now` in from the service for testability), service mapping.
- [ ] **Step 4: Run** → PASS, then `npm run typecheck -w api` → PASS (closes Task 2's required-field gap) [R6].
- [ ] **Step 5: Commit** `feat(api): court and completed filters, guest rows on the venue reservations list`.

### Task 5: CSV export endpoint

**Files:**
- Create: `apps/api/src/reservations/reservation-csv.ts`, `apps/api/src/reservations/reservation-csv.spec.ts`
- Modify: `reservation-payments.service.ts` (extract `findListRows(venueId, actorId, query)` shared by `list` and `exportCsv`), `reservation-admin.controller.ts`, `dto/reservation-payment.dto.ts` (`ExportVenueReservationsDto` = list DTO without paging)
- Test: add to `reservation-list.http.spec.ts`

**Interfaces:**
- Produces: `export function csvCell(value: string): string` (RFC 4180 quoting; prefix `'` when the value starts with `=`, `+`, `-`, `@`, tab or CR); `export function buildReservationsCsv(rows: CsvRow[]): string` with header `Reference,Status,Source,Guest or player,Phone,Courts,Date,Start,End,Total,Paid`; `GET /v1/venues/:venueId/reservations/export` returning `text/csv; charset=utf-8` with `Content-Disposition: attachment; filename="bookings-<venueSlug>-<YYYY-MM-DD>.csv"`, same filters as list, manager only. Stable order (earliest item start descending, then id). The repository fetches at most 5001 rows (a `take` at the database, not an in-memory slice); the CSV emits 5000 and sets `X-Truncated: true` only when the 5001st exists [R8]. `findVenue` (or a new export-metadata reader) also returns the venue `slug` for the filename [R10]. CORS (`main.ts`) must expose `Content-Disposition` and `X-Truncated` to the web origin [R10].
- Date/Start/End are venue-local (timezone from the venue), Total is the decimal string.

- [ ] **Step 1: Unit tests** in `reservation-csv.spec.ts`: `csvCell quotes commas, quotes and newlines`; `csvCell prefixes formula starters =,+,-,@, tab and CR in every text column (guest name, player name, court names)`; `quoted multiline fields round-trip`; `buildReservationsCsv writes header and one row per reservation`; `rows with several courts join names with "; "`.
- [ ] **Step 2: Run** → FAIL. **Step 3: Implement** `reservation-csv.ts`. **Step 4: Run** → PASS.
- [ ] **Step 5: HTTP tests**: `export returns csv with current filters applied`; `export is manager only`; `export route is not shadowed by other reservations routes`; `export caps at 5000 rows, sets X-Truncated only when a 5001st row exists, and does not read more than 5001 reservations` (cap constant injectable for the test); `filename uses the venue slug and the venue-local date`.
- [ ] **Step 6: Run** → FAIL. **Step 7: Implement** service + controller (route declared before any `:param` route; set headers via `@Res({ passthrough: true })`).
- [ ] **Step 8: Run** `npm run test -w api -- reservation` → PASS.
- [ ] **Step 9: Commit** `feat(api): export venue reservations as CSV`.

### Task 6: Schedule `includeCancelled`

**Files:**
- Modify: `apps/api/src/reservations/dto/venue-schedule-query.dto.ts`, `venue-schedule.controller.ts`, `venue-schedule.service.ts` (`getRange` gains `includeCancelled: boolean`), `reservations.repository.ts` (new `listCancelledSchedules`), `venue-dashboard.rules.ts` (`buildCourtBlocks` untouched; add `buildCancelledBlocks`)
- Test: `apps/api/src/reservations/venue-schedule.http.spec.ts`

**Interfaces:**
- Produces: `GET .../schedule?from&to&includeCancelled=true`. `ReservationsRepository.listCancelledSchedules(venueId: string, start: Date, end: Date): Promise<DashboardScheduleRecord[]>` selecting schedules whose reservation `status = CANCELLED` regardless of `isVacant`. Each court in each day gets `cancelledBlocks: VenueDashboardBlock[]` only when requested (absent otherwise, so the default response is byte-identical to today).

- [ ] **Step 1: Tests**: `default response has no cancelledBlocks`; `includeCancelled=true returns cancelled blocks per court and day`; `cancelled blocks do not appear in blocks and do not change booked hours or availability`; `expired reservations are not returned as cancelled`; `non-manager is rejected`; `includeCancelled=maybe is 400`.
- [ ] **Step 2: Run** → FAIL. **Step 3: Implement** (DTO `@IsOptional @Transform @IsBoolean`). **Step 4: Run** → PASS.
- [ ] **Step 5: Commit** `feat(api): include cancelled bookings in the venue schedule on request`.

### Task 7: Web API layer

**Files:**
- Modify: `apps/web/lib/api/venue-admin.ts`, `apps/web/lib/api/venue-schedule.ts` (`getVenueSchedule(venueId, from, to, includeCancelled?: boolean)` forwards `includeCancelled` in axios params only when true) [R3], `apps/web/hooks/venue-admin/use-venue-bookings.ts` (no change expected beyond new query keys), `apps/web/hooks/venue-admin/use-venue-schedule.ts` (passes the flag and keys on it; update every existing caller)
- Create: `apps/web/hooks/venue-admin/use-manual-booking.ts`, `apps/web/lib/validations/manual-booking.ts`, `apps/web/lib/validations/manual-booking.test.mts`

**Interfaces:**
- Produces:
  - `createManualReservation(venueId: string, body: CreateManualReservationRequest): Promise<ReservationResponse>` (POST `/v1/venues/${encodeURIComponent(venueId)}/reservations/manual`, via `reservationRequest`; NOT the unversioned `venue()` helper) [R2]
  - `exportVenueReservations(venueId: string, query: ExportVenueReservationsQuery): Promise<{ blob: Blob; filename: string; truncated: boolean }>` (GET `/v1/venues/${encodeURIComponent(venueId)}/reservations/export`, reads `X-Truncated` and `Content-Disposition`) [R2][R8]
  - `useManualBooking(venueId: string)`: `useMutation` that on success invalidates `["venue-reservations", venueId]` and the schedule/dashboard queries (read `use-venue-schedule.ts` and `use-venue-dashboard.ts` for their keys).
  - `useVenueSchedule(venueId, range, { includeCancelled })` includes the flag in the query key.
  - `manualBookingSchema` (zod): `courtId` uuid, `date` YYYY-MM-DD, `startTime` HH:mm, `durationHours` int 1..max used by the player flow, `guestName` trimmed 1..100, `guestPhone` optional trimmed ≤32, `paidAtCounter` boolean; `toManualBookingRequest(values, timezone): CreateManualReservationRequest` builds the ISO instant with offset using the venue timezone (reuse the helper the calendar or reserve flow uses; do not hand-roll offset maths if one exists).

- [ ] **Step 1: Tests** (`manual-booking.test.mts`, run `npm run test -w web`): `wrapper paths use the /v1 prefix for manual and export and schedule includes includeCancelled only when true (true, false, omitted)` (exercise the wrappers with a stubbed `apiClient`, or extract pure path/param builders into `lib/api` and test those); `rejects blank guest name`; `trims name and phone`; `builds an instant with the venue offset across a DST-free zone (Asia/Manila) and a DST zone`; `rejects malformed time`.
- [ ] **Step 2: Run** → FAIL. **Step 3: Implement** schema + converter. **Step 4: Run** → PASS.
- [ ] **Step 5: Implement** api wrappers and hooks; `npm run typecheck -w web` → PASS.
- [ ] **Step 6: Commit** `feat(web): manual booking api, hook and schema`.

### Task 8: Manual booking dialog and both entry points

**Files:**
- Create: `apps/web/components/venue-admin/bookings/manual-booking-dialog.tsx` (plus a small `manual-booking-form.tsx` if the dialog passes ~200 lines)
- Modify: `apps/web/components/venue-admin/bookings/bookings-page.tsx` (replace the "Manual booking" stub), `apps/web/components/venue-admin/calendar/calendar-actions.tsx` and `calendar-page.tsx` (replace the "Add booking" stub, prefill current court/date), `apps/web/components/venue-admin/bookings/bookings-table.tsx` and `booking-view.ts` (guest name fallback, "Manual" chip, `paymentChip` shows "Paid at counter"/"Unpaid" for MANUAL), `apps/web/components/venue-admin/reservation-review-dialog.tsx` (null-safe for guest rows)
- Test: `apps/web/components/venue-admin/bookings/booking-view.test.mts` if pure helpers change (place under `lib/` if the test glob requires it: the web test glob is `lib/**/*.test.mts`, so put new pure helpers in `lib/venue-admin/`)

**Interfaces:**
- Consumes: Task 7 hook/schema; existing `closure-dialog.tsx` / `dialog-styles.ts` for dialog look; `useCourts` for the court list.
- Produces: `ManualBookingDialog({ venueId, timezone, open, onOpenChange, defaults?: { courtId?: string; date?: string; startTime?: string } }): React.JSX.Element`.

- [ ] **Step 1: Tests** for any new pure helper in `lib/venue-admin/` (e.g. `manualPaymentChip(isPaid)`, guest display name): `guest with no name shows "Walk-in"`; `manual paid shows Paid at counter`.
- [ ] **Step 2: Run** → FAIL. **Step 3: Implement** helpers. **Step 4: Run** → PASS.
- [ ] **Step 5: Build the dialog**: RHF + zod resolver, `@workspace/ui` Dialog/Input/Select/Switch/Button, court select from active courts only, `isPending` disables submit, server `SLOT_TAKEN`/`RULE_VIOLATION` messages shown inline via the existing error helper in `lib/api/api-error`, success toast and close.
- [ ] **Step 6: Wire** Bookings "Manual booking" and Calendar "Add booking" (remove their `ComingSoon` wrappers; keep Share and Export CSV as they are until Task 9).
- [ ] **Step 7: Verify** `npm run typecheck -w web`, `npm run lint -w web`, `npm run test -w web` → PASS. Then run the app and exercise: create from Bookings, create from Calendar with prefill, overlap error, light and dark.
- [ ] **Step 8: Commit** `feat(web): manual booking dialog from bookings and calendar`.

### Task 9: Bookings court filter, Completed KPI, Export CSV

**Files:**
- Modify: `apps/web/lib/venue-admin/bookings-filters.ts` (+ `bookings-filters.test.mts`: add `courtId` to `BookingsFilters`, `EMPTY_FILTERS`, `toQuery`, `hasActiveFilters`), `components/venue-admin/bookings/bookings-toolbar.tsx` (real court `Select` from `useCourts`), `bookings-kpis.tsx` (new prop `completedThisMonth: number | undefined`, remove `ComingSoon`), `bookings-page.tsx` (second `useVenueBookings` call `{ completed: true, ...month, page: 1, pageSize: 1 }`; Export CSV button)
- Modify: toolbar view-toggle ("list" only) stays as is.

**Interfaces:**
- Consumes: Task 4 params, Task 5 `exportVenueReservations`.
- Produces: Export CSV downloads using the current effective filters (not the page); disabled with `isPending` while downloading; shows an error toast on failure and a "showing the first 5,000 rows, narrow your filters" notice when `truncated`.

- [ ] **Step 1: Tests** in `bookings-filters.test.mts`: `toQuery includes courtId only when set`; `hasActiveFilters is true for courtId alone`; `filter patch helper resets page to 1 when the court changes` (extract `applyFilterPatch(filters, patch): BookingsFilters` into `bookings-filters.ts`, use it in the `bookings-page.tsx` callback, and test that production helper) [R9].
- [ ] **Step 2: Run** `npm run test -w web` → FAIL. **Step 3: Implement.** **Step 4: Run** → PASS.
- [ ] **Step 5: Wire UI**: court select, Completed KPI value (`—` while pending, number when loaded), Export CSV (blob → temporary anchor download, revoke URL).
- [ ] **Step 6: Verify** typecheck, lint, test; run the app: filter by court, KPI matches an API count, CSV opens with the right rows, light and dark.
- [ ] **Step 7: Commit** `feat(web): bookings court filter, completed KPI and CSV export`.

### Task 10: Calendar "Show cancelled"

**Files:**
- Modify: `apps/web/components/venue-admin/calendar/calendar-toolbar.tsx` (live `Switch`, remove `ComingSoon`), `calendar-page.tsx` (state, pass `includeCancelled` to `useVenueSchedule`), `calendar-model.ts` (map `cancelledBlocks` to `GridEvent` with new `EventTone` `"ca"`, never counted in `now`/overlap layout of live events), `calendar-grid.tsx` (muted, dashed, non-interactive style via theme tokens), `calendar-legend.tsx` (cancelled swatch)
- Test: `apps/web/lib/venue-admin/calendar-view.test.mts` (pure parts) — if the model mapping is only in `calendar-model.ts`, move the pure mapping helper into `lib/venue-admin/calendar-view.ts` so it is covered by the test glob.

**Interfaces:**
- Consumes: Task 6 response field `cancelledBlocks`.
- Produces: URL/state-driven toggle (default off, preserved when switching day/week).

- [ ] **Step 1: Tests**: `cancelled blocks map to tone "ca" with title and time`; `no cancelledBlocks yields no extra events`; `cancelled events do not shift live event positions`.
- [ ] **Step 2: Run** → FAIL. **Step 3: Implement** mapping, toggle, styles. **Step 4: Run** → PASS.
- [ ] **Step 5: Verify** typecheck, lint, test; run the app: cancel a booking, toggle on, muted block shows, toggle off hides, light and dark.
- [ ] **Step 6: Commit** `feat(web): show cancelled bookings on the calendar`.

### Task 11: Whole-branch verification

- [ ] **Step 1:** `npm run typecheck`, `npm run lint`, `npm run test -w api`, `npm run test -w web`, `npm run build -w web`, `npm run build -w api` → all PASS (report any failure verbatim).
- [ ] **Step 2:** Manual pass in the app for: manual booking from both entries; double-submit; overlap with a player hold; closure; export with filters; completed KPI; cancelled toggle; guest rows in the review dialog and CSV.
- [ ] **Step 3:** Dispatch `code-reviewer` and `ui-consistency-checker` on the branch diff; fix findings.
- [ ] **Step 4:** No push or PR unless the owner asks.

## Self-review notes

- Spec coverage: schema (T1), contract (T2), manual endpoint and rules (T3), list changes incl. court filter and Completed (T4), CSV (T5), includeCancelled (T6), web dialog and entry points (T7, T8), filters/KPI/export UI (T9), calendar toggle (T10). One deliberate deviation from the spec: Completed KPI is a `completed=true` filter on the list endpoint (reusing `total`) instead of a dashboard KPI field, because the Bookings page already derives "confirmed this month" the same way.
- Decision for builder if a `PAST_START` rule code does not exist in `booking-rules.ts`: reject in the service with `BadRequestException` using an `ErrorConstant` message.
