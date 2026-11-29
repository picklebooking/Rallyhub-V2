# Reserve Flow (Slices 1 and 2) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking. Implementer is Codex; Claude reviews each task. Read `AGENTS.md` first.

**Goal:** Replace the sample-data player web app with real public venue/court/availability reads and a manual-payment reservation flow (reserve, "I've paid", proof, admin verify) for the closed beta.

**Architecture:** A new `Reservation` record groups one or more `CourtBooking` rows and owns status, total, hold and payment proof. Slot occupancy stays on `CourtSchedule` rows (still the single overlap source), with a nullable `reservationId` added so expired or cancelled holds stop blocking. Anonymous reads live in a new `public` Nest module. Files (QR, receipts) go browser-to-Cloudflare-R2 through presigned URLs behind a `StorageService` interface.

**Tech Stack:** NestJS, Prisma/Postgres, Better Auth, Jest; Next.js App Router, TanStack Query, React Hook Form + Zod, `@workspace/ui`; `@aws-sdk/client-s3` + `@aws-sdk/s3-request-presigner` for R2.

**Spec:** `docs/superpowers/specs/2026-11-29-reserve-flow-design.md` (approved 2026-11-29). Read it and this plan before starting.

## Global Constraints

- Follow `AGENTS.md`/`CLAUDE.md`: thin controllers, services, repositories (Prisma only in repositories), DTOs with class-validator, explicit return types, no `any`; web uses RHF + Zod, `apps/web/lib/axios.ts`, TanStack Query hooks in `apps/web/hooks/`, `@workspace/ui` primitives, light and dark mode via theme tokens.
- HTTP types live in `packages/shared/api/*.d.ts`, re-exported from `packages/shared/index.d.ts`, imported type-only as `@workspace/shared`.
- Do NOT run `npm install` or any Prisma migration. Print the exact command for the owner (`npm install <pkg> -w api`; `npx prisma migrate dev --name <name>` from `apps/api`). Schema edits follow the `migration-writer` flow; never hand-write SQL.
- No Claude/Codex attribution lines (no `Co-Authored-By`, no "Generated with") in commits or PRs.
- Hold length: `RESERVATION_HOLD_MINUTES = 30`, one exported constant.
- Currency PHP; money is `Decimal(10,2)` in the DB and a **string** in JSON (`"1600.00"`).
- The API resolves the current venue from the subdomain or the `X-Venue-Id` header. Web calls that need a venue send `X-Venue-Id`; public reads take a venue **slug** in the path.
- Existing booking rules (`evaluateBookingRules`) stay authoritative for create, mark-paid and confirm from `AWAITING_PAYMENT`/`EXPIRED`. Owner-approved exception: confirming `PAYMENT_SUBMITTED` checks court bookability and overlap under the lock, but skips time/hours/horizon validation so delayed verification cannot invalidate a paid booking.
- Slot blocking rule (single source: `occupiedOverlapWhere`): a schedule row blocks if `isVacant=false` AND (`reservationId` is null, OR its reservation is `PAYMENT_SUBMITTED`/`CONFIRMED`, OR it is `AWAITING_PAYMENT` with `holdExpiresAt > now`).
- Run API tests with `npm run test -w api -- <pattern>`; web checks with `npm run typecheck -w web`, `npm run lint -w web` and **`npm run test -w web`** (Node test runner over `lib/**/*.test.mts`; there is no React Testing Library, so put logic in `apps/web/lib/**` helpers with `.test.mts` files and keep components thin).
- DB-backed specs **skip silently** when `TEST_DATABASE_URL` is unset. Every task that adds integration specs must run them with it set and report that they actually ran (not skipped).
- Money math uses `Prisma.Decimal` (or integer centavos), never `parseFloat`/floats.
- **Transitions are compare-and-set:** every status change is `updateMany({ where: { id, status: <expected> } })`; a count of 0 means 409.
- **Authorization comes from the reservation, never from `X-Venue-Id`.** For `:reference` routes load the reservation, then authorize against `reservation.venueId` and its tenant. Admin routes that carry `venueId` in the path use the path. A user who is neither the booker nor venue staff gets **404** (not 403) on reservation, proof and receipt routes. `assertCanManageVenue` also admits platform admins; that is accepted (platform admins may view receipts).
- **Route versions.** `VenuesController` is unversioned (`@Controller('venues')`), so venue admin routes are `/venues/:id/...` with **no** `/v1`. New controllers (`public`, `reservations`, `me`) are versioned `v1`. Final URLs are listed in Tasks 4, 7, 8, 8b and must be used verbatim in the web wrappers (Tasks 5 and 9).
- Storage keys always contain a random UUID segment and a trailing-slash prefix: `receipts/{venueId}/{reservationId}/{uuid}.{ext}` and `qr/{venueId}/{uuid}.{ext}`. Old objects are deleted only after the DB commit and only if the key differs.
- Reserve `rallyhub-two` for the production Vercel host: add that host label to `RESERVED_SLUGS` in `venue-slug.utils.ts` so subdomain resolution cannot treat it as a venue.

## Review Focus

1. Two players reserving the same slot at the same instant, including overlapping multi-court carts in opposite court order (deadlock): exactly one wins, no partial reservation, no deadlock. Pinned in Task 6.
2. "I've paid" tapped after the hold expired while the slots were re-booked: refused, nothing changes. Pinned in Task 7.
3. A receipt or proof requested by a different signed-in user, or by staff of a different venue: 404, never a URL. Pinned in Task 7.
4a. Mark-paid or confirm racing a new reservation at the exact moment a hold expires: never two blocking rows on one slot (always re-check under the lock). Pinned in Task 7.
4b. A cart with two overlapping items on the same court: rejected before any insert. Pinned in Task 6.
4. A venue with no rate or no QR: availability says not ready and create is refused. Pinned in Tasks 3 and 6.
5. Selection restored after sign-in containing slots that were taken in between: the taken slots are dropped and named, the rest kept. Pinned in Task 10.

## Order and lanes

**Serial first (one engineer):** Task 1 (schema, owner migrates dev and test DBs, STOP gate), Task 2 (contracts), then Task 4a (the `blockingScheduleWhere`/`occupiedOverlapWhere` change, fixtures cleanup and the `bookingReady` fixture helper). These touch shared files and everything else depends on them.

**Then two lanes:** Lane A: Tasks 3, 4b, 5 (calculators, public reads, web browse). Lane B: Tasks 6, 7, 8, 8b (reservations API; Task 7 has a STOP gate for the owner's `npm install`). **Lane C starts only after A and B land:** Tasks 9, 10, 11, 12. Task 13 last. Only one lane runs the full Jest suite at a time.

---

### Task 1: Schema (one migration)

**Files:**
- Modify: `apps/api/prisma/schema.prisma`
- Modify: `apps/api/src/models/create-booking.model.ts` (add `reservationId`)

**Produces:** Prisma models and fields used by every later task.

- [ ] **Step 1:** Add `enum ReservationStatus { AWAITING_PAYMENT PAYMENT_SUBMITTED CONFIRMED CANCELLED EXPIRED }`.
- [ ] **Step 2:** Add `model Reservation` with: `id` (uuid), `reference` (unique string; `PNRHelper.generateUniqueRefId` is extended in Task 6 to check this table too), `venueId` (relation `onDelete: Restrict`), `userId String?` (relation `onDelete: SetNull`, so deleting a user keeps the reservation, as `CourtBooking.userId` already does), `status` (default `AWAITING_PAYMENT`), `total Decimal(10,2)`, `holdExpiresAt DateTime?`, `proofReferenceNumber String?`, `proofReceiptKey String?`, `submittedAt DateTime?`, `confirmedAt DateTime?`, `rejectedAt DateTime?`, `resolvedById String?`, `rejectionReason String?`, `createdAt`, `updatedAt`; relations to `Venue`, `User`, `bookings CourtBooking[]`, `schedules CourtSchedule[]`; `@@index([venueId, status])`, `@@index([userId])`, `@@index([status, holdExpiresAt])`.
- [ ] **Step 3:** Add nullable `reservationId` (FK to `Reservation`, `onDelete: Restrict`) with an index to both `CourtBooking` and `CourtSchedule`.
- [ ] **Step 4:** Add to `Venue`: `hourlyRate Decimal? @db.Decimal(10,2)`, `eveningRate Decimal? @db.Decimal(10,2)`, `eveningStartsAtMinute Int @default(1020)`, `paymentQrKey String?`.
- [ ] **Step 5:** Update `apps/api/src/test-support/fixtures.ts` `cleanup()` to delete reservations **after** bookings and schedules and **before** venues, and add a fixture helper `createBookingReadyVenue(...)` that sets `hourlyRate` and `paymentQrKey` (Task 6 and the existing court-book HTTP specs use it). `CourtBooking.totalPrice` is set to the item price on creation and `isPaid` stays unused for new rows (legacy only); the reservation status is the payment source of truth.
- [ ] **Step 6:** `npm run db:generate` is allowed (client generation only). **STOP GATE:** print these owner commands and wait for the owner to confirm they ran: `cd apps/api && npx prisma migrate dev --name add_reservations_and_venue_payment` and `cd apps/api && DATABASE_URL=$TEST_DATABASE_URL npx prisma migrate deploy` (test database). Do not run them.
- [ ] **Step 7:** `npm run typecheck -w api` passes after generate. Commit `feat(api): reservation and venue payment schema`.

---

### Task 2: Shared contracts

**Files:**
- Create: `packages/shared/api/public-venues.d.ts`, `packages/shared/api/reservations.d.ts`
- Modify: `packages/shared/index.d.ts` (re-export, including `ReservationErrorBody`, `ReservationErrorCode`, `ManagedVenue`, `ManagedVenuesResponse`), `packages/shared/api/venues.d.ts` (add `VenuePaymentSettingsResponse`, `PutVenuePaymentSettingsRequest`)

**Produces** (exact names; later tasks import these):

```ts
// public-venues.d.ts
export type SlotState = "available" | "booked" | "held" | "closed" | "past" | "openplay"
export type PublicCourt = { id: string; name: string; status: "ACTIVE" | "MAINTENANCE" | "INACTIVE" }
export type PublicVenue = {
  id: string; slug: string; name: string; address: string | null; city: string | null
  coverImage: string | null; description: string | null; phone: string | null; email: string | null
  timezone: string; hourlyRate: string | null; eveningRate: string | null
  eveningStartsAtMinute: number; bookingReady: boolean; courtCount: number
  minDurationHours: number; maxDurationHours: number; horizonDays: number
}
export type ListPublicVenuesResponse = { venues: PublicVenue[] }
export type PublicVenueResponse = PublicVenue & { courts: PublicCourt[] }
export type AvailabilitySlot = { start: string; startMinute: number; state: SlotState; price: string | null } // start = ISO instant with the venue offset; startMinute = minute of the venue-local date (can be >= 1440 for a window that crosses midnight)
export type CourtAvailability = { courtId: string; name: string; slots: AvailabilitySlot[] }
export type VenueAvailabilityResponse = {
  venueId: string; slug: string; date: string // YYYY-MM-DD, venue-local
  timezone: string; bookingReady: boolean; courts: CourtAvailability[]
}
```

```ts
// reservations.d.ts
export type ReservationStatus = "AWAITING_PAYMENT" | "PAYMENT_SUBMITTED" | "CONFIRMED" | "CANCELLED" | "EXPIRED"
export type ReservationItemRequest = { courtId: string; start: string; durationHours: number } // start = ISO instant with offset
export type CreateReservationRequest = { items: ReservationItemRequest[]; openPlay?: { capacity?: number; isPublic?: boolean } }
export type ReservationItem = { bookingId: string; courtId: string; courtName: string; start: string; end: string; durationHours: number; price: string }
export type ReservationResponse = {
  id: string; reference: string; status: ReservationStatus
  venue: { id: string; slug: string; name: string; phone: string | null; email: string | null }
  items: ReservationItem[]; total: string; holdExpiresAt: string | null
  qrUrl: string | null; proof: { referenceNumber: string | null; hasReceipt: boolean }
  rejectionReason: string | null; submittedAt: string | null; confirmedAt: string | null
  openPlay: { bookingId: string; joinToken: string } | null
}
export type AttachProofRequest = { referenceNumber?: string; receiptKey?: string }
export type ProofUploadUrlRequest = { contentType: "image/jpeg" | "image/png" | "image/webp"; sizeBytes: number }
export type UploadUrlResponse = { uploadUrl: string; key: string; expiresInSeconds: number }
export type DownloadUrlResponse = { url: string; expiresInSeconds: number }
export type RejectReservationRequest = { reason?: string }
export type ReservationErrorCode =
  | "SLOT_TAKEN" | "SLOT_TAKEN_AFTER_EXPIRY" | "BUSY" | "VENUE_NOT_READY"
  | "RULE_VIOLATION" | "INVALID_TRANSITION" | "OVERLAPPING_ITEMS" | "PROOF_INVALID"
export type ReservationErrorBody = {
  statusCode: number; message: string; code: ReservationErrorCode
  courtId?: string; start?: string
  venue?: { name: string; phone: string | null; email: string | null } // present on SLOT_TAKEN_AFTER_EXPIRY
}
export type ManagedVenue = { id: string; slug: string; name: string; tenantId: string }
export type ManagedVenuesResponse = { venues: ManagedVenue[] }
export type ListVenueReservationsQuery = { status?: ReservationStatus }
export type ListVenueReservationsResponse = { reservations: (ReservationResponse & { player: { id: string; email: string; name: string | null }; needsProof: boolean })[] }
```

```ts
// venues.d.ts additions
export type PutVenuePaymentSettingsRequest = { hourlyRate: string; eveningRate?: string | null; eveningStartsAtMinute?: number }
export type VenuePaymentSettingsResponse = { venueId: string; hourlyRate: string | null; eveningRate: string | null; eveningStartsAtMinute: number; hasQr: boolean; qrUrl: string | null }
```

- [ ] **Step 1:** Create the types exactly as above and re-export from `index.d.ts`.
- [ ] **Step 2:** `npm run typecheck -w web && npm run typecheck -w api` pass. Commit `feat(shared): public venue, availability and reservation contracts`.

---

### Task 3: Availability computation and pricing (pure)

**Also modify:** `apps/api/src/court-book/booking-rules.ts`: export `weekday` and `shiftDate` (currently module-private) so availability reuses the hours logic instead of re-deriving it.

**Files:**
- Create: `apps/api/src/public/availability.ts`, `apps/api/src/public/availability.spec.ts`, `apps/api/src/court-book/pricing.ts`, `apps/api/src/court-book/pricing.spec.ts`

**Interfaces:**
- Consumes: `BookingRules`, `evaluateBookingRules`, `localParts`, `toInstant` from `court-book/booking-rules.ts`.
- Produces:
  - `export function priceHour(args: { startMinute: number; hourlyRate: string; eveningRate: string | null; eveningStartsAtMinute: number }): string`
  - `export function priceBooking(args: { startMinuteOfDay: number; durationHours: number; hourlyRate: string; eveningRate: string | null; eveningStartsAtMinute: number }): string` (sum of per-hour prices; an hour is evening when its start minute is `>= eveningStartsAtMinute`; evening rate falls back to `hourlyRate`).
  - `export type OccupiedRange = { courtId: string; start: Date; end: Date; kind: 'booked' | 'held' | 'openplay' }`
  - `export function computeDayAvailability(args: { date: LocalDate; timezone: string; now: Date; rules: BookingRules; courts: { id: string; name: string; status: 'ACTIVE' | 'MAINTENANCE' | 'INACTIVE' }[]; occupied: OccupiedRange[]; rates: { hourlyRate: string | null; eveningRate: string | null; eveningStartsAtMinute: number } }): CourtAvailability[]` using the shared type. Slots are **on-the-hour start times only**, covering the venue's opening window for that weekday; each slot is `past` if before `now`, `closed` if outside hours or the court is not `ACTIVE`, otherwise `openplay`/`held`/`booked` when overlapped by an occupied range of that kind, else `available`. A slot is `available` only if a booking of `max(rules.minDurationHours, 1)` hours starting there passes `evaluateBookingRules` (so a venue with `minDurationHours = 2` is not shown all-closed; the grid selection and `selectionToItems` enforce min/max duration, see Task 5). `price` is null when `hourlyRate` is null. **Midnight and closed days:** date D's slots are D's window including any tail past midnight (a window such as 18:00 to 02:00 yields slots with `startMinute` 1080..1559); the occupied query spans `[windowStart, windowEnd]`. A weekday with no window returns `slots: []` for every court (the UI shows "Closed today"). `start` is the ISO instant with the venue's UTC offset (use `toInstant`). Money uses `Prisma.Decimal`.

- [ ] **Step 1:** Write failing tests (names and assertions): `priceBooking charges evening rate from 17:00 hour start`, `priceBooking falls back to hourly when evening rate is null`, `priceBooking sums a booking that crosses the evening boundary (16:00 for 2h = hourly + evening)`; `computeDayAvailability marks hours before now as past`, `marks maintenance courts closed`, `marks a held reservation as held and a confirmed one as booked`, `opening at 06:30 yields 07:00 as first slot`, `a HALF_HOUR venue still returns on-the-hour slots only`, `a closed weekday returns empty slots`, `minDurationHours 2 does not close every slot`, `a window crossing midnight yields startMinute above 1440 and ISO starts on the next date`, `uses venue timezone not UTC (Asia/Manila date near midnight UTC)`.
- [ ] **Step 2:** Run `npm run test -w api -- availability pricing` and see FAIL.
- [ ] **Step 3:** Implement both modules as pure functions (no Prisma). Reuse rule code; do not re-derive hours logic.
- [ ] **Step 4:** Tests PASS. Commit `feat(api): availability and pricing calculators`.

---

### Task 4a: Blocking rule (serial, before the lanes split)

**Files:**
- Modify: `apps/api/src/court-book/court-book.repository.ts:20` (`occupiedOverlapWhere`), `apps/api/src/court-book/court-book.repository.spec.ts:123,125` (exact-shape `toEqual`, update), `court-book.http.spec.ts:43`, `apps/api/src/open-play/open-play.integration.spec.ts:541,566,592`

**Produces:**
- `export function blockingScheduleWhere(now: Date): Prisma.CourtScheduleWhereInput` implementing the Global Constraints blocking rule, and `occupiedOverlapWhere(courtId: string, start: Date, end: Date, now: Date): Prisma.CourtScheduleWhereInput` that composes it. Both availability (Task 4b) and every overlap check use these; there is no second copy of the rule. Callers of `occupiedOverlapWhere` today: `reserveCourt` (`court-book.repository.ts:122`) and the three spec files above. Open Play cancel does **not** call it (it frees rows with `courtSchedule.updateMany({ where: { referenceId, courtId } })`), so every `CourtSchedule.referenceId` must equal its booking's `referenceId` (Task 6).
- When excluding a reservation's own rows (Task 7), use `OR: [{ reservationId: null }, { reservationId: { not: id } }]`; plain `{ not: id }` silently drops NULL (legacy) rows.

- [ ] **Step 1:** Write failing unit tests for each reservation state and for null `reservationId`: `legacy rows with null reservation block`, `AWAITING_PAYMENT with future hold blocks`, `AWAITING_PAYMENT with expired hold does not block`, `PAYMENT_SUBMITTED blocks with no expiry`, `CONFIRMED blocks`, `CANCELLED and EXPIRED do not block`.
- [ ] **Step 2:** Implement, update the callers and specs; `npm run test -w api -- court-book open-play` passes with `TEST_DATABASE_URL` set (report that integration specs ran). Commit `feat(api): reservation-aware slot blocking`.

---

### Task 4b: Public reads (anonymous API)

**Files:**
- Create: `apps/api/src/public/public.module.ts`, `public.controller.ts`, `public.service.ts`, `public.repository.ts`, plus `*.spec.ts` and `public.http.spec.ts`
- Modify: `apps/api/src/app.module.ts` (register), `apps/api/src/constants/routes.constant.ts` (`PUBLIC: 'public'`)

**Interfaces:**
- Consumes: `computeDayAvailability`, shared public types, `bookingRulesFromRecord`.
- Produces (all `@AllowAnonymous()`, version 1): `GET /v1/public/venues` → `ListPublicVenuesResponse` (ACTIVE venues of ACTIVE tenants only); `GET /v1/public/venues/:slug` → `PublicVenueResponse` (404 for non-ACTIVE or unknown); `GET /v1/public/venues/:slug/availability?date=YYYY-MM-DD` → `VenueAvailabilityResponse` (400 on bad date or beyond horizon+1 day; defaults to venue-local today). `bookingReady` = `hourlyRate != null && paymentQrKey != null`.
- Consumes `blockingScheduleWhere(now)` from Task 4a. **Open Play state:** `CourtSchedule` has no relation to `CourtBooking` (only `referenceId` links them), so load the day's open-play bookings with the viewable filter (`isOpenPlay`, `isOpenPlayPublic`, reservation `CONFIRMED` or legacy null) and map them to schedule rows by `referenceId` + `courtId`; those slots are `openplay`, other blocking rows are `booked`/`held` by reservation status.

- [ ] **Step 1:** Write failing specs: `lists only ACTIVE venues`, `does not expose email/userId/tenantId of any user`, `404 for inactive venue slug`, `bookingReady is false without a QR`, `availability marks an expired AWAITING_PAYMENT hold as available`, `availability marks PAYMENT_SUBMITTED as held and CONFIRMED as booked`, `availability marks a public confirmed open play booking as openplay`, `availability rejects date outside horizon`.
- [ ] **Step 2:** Run `npm run test -w api -- public` and see FAIL.
- [ ] **Step 3:** Implement. One availability query set per request (constant number of queries). Public throttle: apply the existing throttler with a stricter limit on these routes.
- [ ] **Step 4:** PASS. Commit `feat(api): anonymous venue, court and availability reads`.

---

### Task 5: Web browse on real data

**Files:**
- Create: `apps/web/lib/api/public-venues.ts`, `apps/web/hooks/public/use-public-venues.ts`, `use-public-venue.ts`, `use-venue-availability.ts`
- Modify: `apps/web/components/site/venues/marketplace-page.tsx`, `venue-grid-card.tsx`, `filter-panel.tsx`, `map-view.tsx`, `apps/web/components/site/venue/venue-page.tsx`, `availability-grid.tsx`, `date-rail.tsx`, `venue-about.tsx`, `venue-hero.tsx`, `apps/web/components/site/home/venues-rail.tsx`, `apps/web/app/(site)/venues/page.tsx`, `apps/web/app/(site)/venues/[slug]/page.tsx`
- Delete or reduce: `apps/web/lib/venues/sample-venues.ts`, `sample-venue-details.ts`, `apps/web/lib/booking/sample-availability.ts` (keep only exports still used by marketing home sections, clearly marked sample)
- Other importers of those sample/preview modules that must be updated or removed (find with `grep -rn "sample-venues\|sample-venue-details\|sample-availability\|booking/preview\|booking/confirmation" apps/web`): `components/dashboard/dashboard-breadcrumbs.ts`, `components/components-gallery/components-gallery-page.tsx`, `app/(protected)/components/error-preview/page.tsx`, `components/site/venue/venue-open-play.tsx`, `lib/venues/filter-venues.ts` (+ test), `lib/booking/confirmation.ts` (+ test), `lib/booking/preview.ts` (+ test; this is where `NEXT_PUBLIC_BOOKING_PREVIEW` lives)
- Modify: `apps/web/lib/booking/availability-grid.ts` (add `"held"` to `CellState`; replace the `string[]` of `slotKey(courtIndex, hour)` selection with the new `SelectedCell` type below, keyed by `courtId` and the venue-local `start` ISO string)

**Interfaces:**
- Consumes: `ListPublicVenuesResponse`, `PublicVenueResponse`, `VenueAvailabilityResponse`.
- Produces: `listPublicVenues(): Promise<ListPublicVenuesResponse>` (GET `/v1/public/venues`), `getPublicVenue(slug: string): Promise<PublicVenueResponse>` (GET `/v1/public/venues/{slug}`), `getVenueAvailability(slug: string, date: string): Promise<VenueAvailabilityResponse>` (GET `/v1/public/venues/{slug}/availability?date=`); hooks `usePublicVenues()`, `usePublicVenue(slug)`, `useVenueAvailability(slug, date)`.
- `export type SelectedCell = { courtId: string; start: string }` and `selectionToItems(cells: SelectedCell[], rules: { minDurationHours: number; maxDurationHours: number }): { items: ReservationItemRequest[]; errors: string[] }` in `apps/web/lib/booking/selection.ts`: merges consecutive hours on the same court into one item (using each cell's ISO `start`, no browser timezone math), splits gaps into separate items, and **splits any run longer than `maxDurationHours` into several items**; a run shorter than `minDurationHours` is reported in `errors` and the CTA stays disabled. The venue's `minDurationHours`/`maxDurationHours` come from `GET /v1/public/venues/{slug}` (add `minDurationHours`, `maxDurationHours` to `PublicVenue` in Task 2).

- [ ] **Step 1:** Write failing tests for `selectionToItems` (`merges consecutive hours on one court`, `splits a gap into two items`, `keeps courts separate`, `uses the cell start ISO strings unchanged`, `splits a run longer than max duration`, `reports a run shorter than min duration`).
- [ ] **Step 2:** Implement wrappers, hooks (handle `isPending`, error and empty states explicitly), and rewire the pages. Remove rating, review count, amenities, court-type and map-pin UI that has no data; "today's slots" chips come from availability. Venue with `bookingReady: false` shows "Online booking isn't available yet" and no CTA. Slug not found returns the existing not-found page. Open Play venue section uses the real `GET /v1/open-play?venueId=` listing.
- [ ] **Step 3:** `npm run typecheck -w web && npm run lint -w web && npm run test -w web` pass; run the app and check marketplace and a venue page in light and dark mode with real seeded data (`npm run db:seed -w api`; extend the seed to set `hourlyRate` and a placeholder `paymentQrKey` only in dev).
- [ ] **Step 4:** Commit `feat(web): browse real venues and availability`.

---

### Task 6: Reservation creation (API)

**Files:**
- Create: `apps/api/src/reservations/` with `reservations.module.ts`, `reservations.controller.ts`, `reservations.service.ts`, `reservations.repository.ts`, `dto/create-reservation.dto.ts`, specs (`*.spec.ts`, `reservations.http.spec.ts`, `reservations.integration.spec.ts`)
- Modify: `court-book.service.ts` (old endpoint delegates to `ReservationsService`; `CourtBookModule` imports `ReservationsModule` **one way only**), `court-book.repository.ts` (`reserveCourt` becomes a thin wrapper over the new locking helper or is removed together with its callers; its "every occupancy write goes through here" invariant moves to the helper), `apps/api/src/helper/pnr.helper.ts` (`generateUniqueRefId` must also check `Reservation.reference`), `apps/api/src/app.module.ts`, `routes.constant.ts` (`RESERVATIONS: 'reservations'`), `apps/api/src/constants/error-code.constant.ts` (messages for `ReservationErrorCode`), existing `court-book.http.spec.ts` and `court-book-rules.http.spec.ts` (book against `createBookingReadyVenue` from Task 1)
- Create also: `apps/api/src/reservations/reserve-in-tx.ts` exporting `lockAndReserveCourts(tx, args)` (the court lock, rule re-check, overlap check and inserts; lives in `reservations/` so there is no module cycle)

**Interfaces:**
- Consumes: `occupiedOverlapWhere(courtId, start, end, now)`, `priceBooking`, `PNRHelper`, `OpenPlayTokenHelper`, `evaluateBookingRules`.
- Produces: `POST /v1/reservations` (auth required, venue via `@CurrentVenue()`), body `CreateReservationRequest`, returns `ReservationResponse` (201). `ReservationsService.create(venueId: string, dto: CreateReservationDto, owner: { id: string; email: string }): Promise<ReservationResponse>`. `ReservationsRepository.createWithBookings(args): Promise<CreateReservationOutcome>` where `CreateReservationOutcome = { kind: 'CREATED'; reservationId: string } | { kind: 'VENUE_NOT_READY' } | { kind: 'COURT_NOT_BOOKABLE'; courtId: string } | { kind: 'SLOT_TAKEN'; courtId: string; start: string } | { kind: 'RULE_VIOLATION'; code: BookingRuleViolation; courtId: string } | { kind: 'BUSY' }`. Conflict responses (HTTP 409) include `{ courtId, start }` of the taken slot so the web app can name it.
- Rules: 1 to 20 items; all courts must belong to the venue; lock courts in **sorted court-id order** inside one interactive transaction (deadlock avoidance), re-check rules and overlap per item under the lock, create `Reservation` (`AWAITING_PAYMENT`, `holdExpiresAt = now + RESERVATION_HOLD_MINUTES`), then a `CourtSchedule` and `CourtBooking` per item with the `reservationId`. Open Play: allowed only when `items.length === 1`, else 400. Open Play fields reuse existing validation. Reference from `PNRHelper`; per-booking `referenceId` equals the reservation reference with a `-N` suffix, and **each item's `CourtSchedule.referenceId` equals its `CourtBooking.referenceId` exactly** (Open Play cancel frees rows by `referenceId` + `courtId`). A unique-constraint (P2002) on the reference inside the transaction is mapped to a retry or `BUSY`, not a 500. **Self-overlap:** before the transaction, the service rejects carts with two items overlapping on the same court (`OVERLAPPING_ITEMS`, 400), because all overlap checks run before the inserts. Old `POST /v1/booking/create-booking` calls this with one item and returns the existing `CreateBookingResponse` shape with `bookingReferenceID` = the reservation reference.

- [ ] **Step 1:** Write failing tests: `creates reservation, bookings and schedules atomically`, `all-or-nothing when one item conflicts (no rows left)`, `409 includes courtId and start of the taken slot`, `two concurrent reservations for the same slot: exactly one succeeds` (integration, uses burst-gate helper), `opposite court order carts do not deadlock` (integration), `VENUE_NOT_READY when rate or QR missing`, `rejects courts from another venue`, `total equals priceBooking per item summed`, `open play with 2 items is 400`, `old create-booking endpoint returns AWAITING_PAYMENT reservation (no free path)`, `an expired AWAITING_PAYMENT hold does not block a new reservation`, `rejects overlapping items in one cart`, `schedule referenceId equals booking referenceId`, `reference collision with an existing reservation retries`.
- [ ] **Step 2:** Run `npm run test -w api -- reservations court-book` with `TEST_DATABASE_URL` set and see FAIL.
- [ ] **Step 3:** Implement per the rules above. Keep Prisma in the repository.
- [ ] **Step 4:** PASS (including pre-existing court-book suites, now using `createBookingReadyVenue`); report that integration specs ran, not skipped. Commit `feat(api): create reservations with all-or-nothing slots`.

---

### Task 7: Payment states, proof and admin transitions (API)

**Files:**
- Create: `apps/api/src/storage/storage.service.ts`, `storage.module.ts`, `r2-storage.service.ts`, `fake-storage.service.ts`, `storage.service.spec.ts`
- Modify: `apps/api/src/reservations/*` (service, repository, controller, DTOs, specs), `apps/api/.env.example` (+ `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_BUCKET`, `CRON_SECRET`), `apps/api/src/config/` (validate the new env vars as optional in dev, required in production)
- `@aws-sdk/client-s3` and `@aws-sdk/s3-request-presigner` are **already installed** in `apps/api` (owner ran the install on 2026-11-29; `package.json` and `package-lock.json` changes are uncommitted and belong in this task's commit). No stop gate.

**Interfaces:**
- Produces: `abstract class StorageService { abstract createUploadUrl(key: string, contentType: string, sizeBytes: number): Promise<{ uploadUrl: string; expiresInSeconds: number }>; abstract createDownloadUrl(key: string): Promise<{ url: string; expiresInSeconds: number }>; abstract headObject(key: string): Promise<{ sizeBytes: number; contentType: string } | null>; abstract deleteObject(key: string): Promise<void> }`; `R2StorageService` (S3 client, endpoint `https://<R2_ACCOUNT_ID>.r2.cloudflarestorage.com`, 5 minute upload and download URLs; the presigned PUT **signs `ContentType` and `ContentLength`** via `signableHeaders`, so a different size or type is rejected by R2); `FakeStorageService` for tests (in-memory map). Key helpers (UUID segment, see Global Constraints): `receiptKey(venueId: string, reservationId: string, ext: string): string` and `qrKey(venueId: string, ext: string): string`. Limits: `image/jpeg|png|webp` only, `MAX_PROOF_BYTES = 5 * 1024 * 1024`. `PUT proof` and `PUT payment-qr` call `headObject` and refuse a key whose object is missing, over the limit or the wrong type.
- Dev without R2: add a dev-only route `PUT /v1/dev/uploads/:key` (guarded by `NODE_ENV !== 'production'`, under the existing `dev-tools` module) that `FakeStorageService.createUploadUrl` points at, so the full upload cycle is testable manually without Cloudflare.
- Endpoints (`v1/reservations`, auth required unless stated): `GET /:reference` (booker or venue staff; includes `qrUrl` signed link when status is `AWAITING_PAYMENT`/`PAYMENT_SUBMITTED`); `POST /:reference/mark-paid` (booker); `PUT /:reference/proof` (booker; body `AttachProofRequest`; only in `AWAITING_PAYMENT`/`PAYMENT_SUBMITTED`); `POST /:reference/proof/upload-url` (booker; same status limit); `GET /:reference/proof/receipt-url` (booker or venue staff); staff routes: `GET /v1/venues/:venueId/reservations?status=` (on the versioned reservations controller, path venue authoritative, `assertCanManageVenue`), `POST /:reference/confirm`, `POST /:reference/reject` (`RejectReservationRequest`); `GET /v1/internal/reservations/expire` (`@AllowAnonymous()` so the global auth guard does not 401 first; requires `Authorization: Bearer ${CRON_SECRET}`, 401 otherwise; Vercel cron sends GET with that header from the env var) marks overdue `AWAITING_PAYMENT` as `EXPIRED`.
- **Lazy expiry decision:** the booker's `GET` does **not** mark `EXPIRED`; only the sweep does, and the sweep is not required for correctness. `mark-paid` is accepted from `AWAITING_PAYMENT` **and from `EXPIRED`** (the late-tap case) subject to the locked re-check below. The web page keeps "I've paid" visible after the countdown reaches zero (see Task 11).
- **State machine (all inside one interactive transaction, with the court locks of the reservation's courts taken in sorted court-id order, same lock helper as creation):** every transition is compare-and-set on `status`. `mark-paid`: from `AWAITING_PAYMENT` or `EXPIRED`; **always** re-run the overlap check under the lock against blocking rows excluding this reservation's own rows (`OR: [{ reservationId: null }, { reservationId: { not: id } }]`), regardless of what `holdExpiresAt` says; if blocked, 409 `SLOT_TAKEN_AFTER_EXPIRY` with venue contact and no change; else set `PAYMENT_SUBMITTED`, `submittedAt`, `holdExpiresAt = null`, and if it was `EXPIRED` make its schedule rows blocking again. `proof`: at least one of `referenceNumber`/`receiptKey`; a `receiptKey` must start with this reservation's own prefix `receipts/{venueId}/{reservationId}/`; replacing deletes the old object only after commit and only if the key differs. `confirm`: from `PAYMENT_SUBMITTED` or `AWAITING_PAYMENT`, or `EXPIRED`, always with the same locked re-check; sets `CONFIRMED`, `confirmedAt`, `resolvedById`. `reject`: from `PAYMENT_SUBMITTED`, `AWAITING_PAYMENT`, or `CONFIRMED` (staff-only; owner-approved Task 8 clarification); sets `CANCELLED`, `rejectedAt`, `rejectionReason`, `resolvedById`, marks the reservation's schedule rows `isVacant=true`/`isActive=false` and its bookings `isActive=false`. Expire sweep: `updateMany({ where: { status: 'AWAITING_PAYMENT', holdExpiresAt: { lt: now } }, data: { status: 'EXPIRED' } })`. Any compare-and-set that matches 0 rows returns 409 `INVALID_TRANSITION`.

- [ ] **Step 1:** Write failing tests: `mark-paid clears the hold`, `late mark-paid succeeds after expiry when slots still free`, `late mark-paid is 409 SLOT_TAKEN_AFTER_EXPIRY when re-booked and changes nothing`, `mark-paid and a concurrent new reservation at the expiry instant never leave two blocking rows` (integration, burst-gate), `confirm re-checks overlap even when the hold looks live`, `a second concurrent confirm and reject: exactly one wins`, `proof requires at least one field`, `receiptKey for another reservation is rejected`, `receiptKey whose object is missing or over 5MB is rejected` (fake `headObject`), `upload-url rejects non-image types and sizes over 5MB`, `receipt-url is 404 for a different user and for staff of another venue`, `staff of the venue and the booker get the receipt url`, `reservation authorization ignores X-Venue-Id`, `confirm/reject only for venue managers`, `reject frees the slot and deactivates bookings (a new reservation for it succeeds)`, `GET reservation does not expire it`, `expire sweep requires CRON_SECRET (401 without) and only expires overdue AWAITING_PAYMENT`, `a PAYMENT_SUBMITTED reservation is never swept`.
- [ ] **Step 2:** Run `npm run test -w api -- reservations storage` with `TEST_DATABASE_URL` set and see FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** PASS; report that integration specs ran. Env validation for the R2 vars is **required only when `R2_ENABLED=true`** (so production does not crash before the owner finishes setup). Commit `feat(api): manual payment states, proof storage and admin transitions`.

---

### Task 7c: Per-user rate limits and durable hold cap (owner addition)

- Route-scoped `@UseGuards`, session user id with IP fallback, never `APP_GUARD`: create 10/min (shared with legacy create); proof upload-url 10/min and 30/hour; proof PUT and mark-paid 10/min; receipt URL 30/min; QR upload-url and QR PUT 10/min; confirm/reject share 60/min. Named constants and optional `*_RATE_LIMIT_MAX` / `*_RATE_LIMIT_TTL_MS` overrides live in `config/rate-limit.config.ts`.
- `MAX_ACTIVE_HOLDS_PER_USER = 3`: count `AWAITING_PAYMENT` with `holdExpiresAt > now` globally for that user, in the creation transaction. Lock the user row before sorted court locks so concurrent requests across courts/venues cannot exceed three; reject with HTTP 429 and shared `TOO_MANY_HOLDS` error body.
- Counters are **in memory per serverless instance**, a known backlog limitation. The transactional hold cap, 5 MB object validation and 5-minute signed URLs are the real cross-instance guards.
- Tests cover create/upload-url limits, independent hourly budget, same-IP user isolation, expired/submitted holds excluded, and a concurrent burst capped at three. Existing DB suites expire their own fixture holds between cases when reusing users.
- Web Tasks 9–11: no polling loops. `pollInterval(status, consecutiveErrors)` returns 30 seconds only for `AWAITING_PAYMENT` / `PAYMENT_SUBMITTED`, stops after three consecutive errors and on all other statuses; unit test it. Never poll in background tabs. Availability is not polled (refetch on date change/focus). Every mutation explicitly uses `retry: false`; uploads never automatically retry. Reserve / I've paid / upload actions remain disabled for the entire request, and duplicate submits are ignored. Countdown owns exactly one interval with cleanup.

---

### Task 8: Venue payment settings and Open Play payment gating (API)

**Owner decision recorded (my call, flagged):** a booker can cancel an Open Play reservation only while it is `AWAITING_PAYMENT`. Once `PAYMENT_SUBMITTED` or `CONFIRMED`, the booker gets 409 "contact the venue" (refunds are manual and venue-handled); venue staff handle both `PAYMENT_SUBMITTED` and `CONFIRMED` cancellations via the staff-only reject route (status becomes `CANCELLED`, with rejection metadata and slots released under court locks and compare-and-set). Legacy bookings (null reservation) keep today's cancel behavior.

**Files:**
- Modify: `apps/api/src/venues/venues.controller.ts`, `venues.service.ts`, `venues.repository.ts`, `dto/` (new `put-venue-payment-settings.dto.ts`), specs; `apps/api/src/open-play/open-play.repository.ts`, `open-play.service.ts`, specs

**Interfaces:**
- Produces (venues controller is **unversioned**, final URLs): `GET /venues/:id/payment-settings` → `VenuePaymentSettingsResponse`; `PUT /venues/:id/payment-settings` (`PutVenuePaymentSettingsRequest`, validates positive decimals, `eveningStartsAtMinute` 0 to 1439); `POST /venues/:id/payment-qr/upload-url` (`ProofUploadUrlRequest` → `UploadUrlResponse`); `PUT /venues/:id/payment-qr` (`{ key: string }`; key must start with `qr/{venueId}/`, passes `headObject` checks, replacing deletes the old object after commit if the key differs). All require `assertCanManageVenue`, with the venue taken from the path.
- Open Play: put the reservation-status filter (`CONFIRMED` or null reservation) in `openPlayViewableWhere()` in `open-play.repository.ts`, **not** in `openPlayLiveScalars()` (that builder is deliberately scalar-only because the lock's `updateMany` uses it). `enableOpenPlay` checks the reservation status **after** the lock and returns 409 on unconfirmed. Cancel of an Open Play booking takes the **court lock first** (same order as reservation transitions: court, then reservation, then bookings) to avoid a lock-order deadlock with reject; the booker-cancel rule above is enforced after the lock; cancel also cancels the whole single-booking reservation (`CANCELLED`).

- [ ] **Step 1:** Write failing tests: `non-manager cannot read or set payment settings`, `rate validation rejects zero, negative, non-numeric`, `qr key from another venue is rejected`, `open play listing hides bookings whose reservation is AWAITING_PAYMENT or PAYMENT_SUBMITTED`, `legacy bookings with null reservation still appear`, `enableOpenPlay is 409 on an unconfirmed reservation`, `booker cancel of open play is allowed while AWAITING_PAYMENT and frees the slot`, `booker cancel is 409 once PAYMENT_SUBMITTED or CONFIRMED`, `open play cancel and staff reject racing do not deadlock` (integration).
- [ ] **Step 2:** Run `npm run test -w api -- venues open-play` with `TEST_DATABASE_URL` set and see FAIL, implement, PASS (report integration specs ran).
- [ ] **Step 3:** Commit `feat(api): venue payment settings, QR upload and open play payment gating`.

---

### Task 8b: Managed venues endpoint (API)

**Files:** Create `apps/api/src/me/` (`me.module.ts`, `me.controller.ts`, `me.service.ts`, specs); modify `app.module.ts`, `authorization.repository.ts` (query for active OWNER/STAFF memberships, tenant-wide expanded to that tenant's venues).

**Produces:** `GET /v1/me/managed-venues` → `ManagedVenuesResponse` (auth required; empty list for plain players). Same membership logic as `hasVenueManagerMembership`, active members only.

- [ ] **Step 1:** Write failing tests: `returns venues for a tenant-wide STAFF membership`, `returns only the scoped venue for a venue-scoped membership`, `ignores inactive memberships`, `empty for a plain player`.
- [ ] **Step 2:** Implement, PASS. Commit `feat(api): managed venues endpoint`.

---

### Task 9: Web API wrappers and hooks for reservations

**Files:**
- Create: `apps/web/lib/api/reservations.ts`, `apps/web/lib/api/venue-admin.ts`, `apps/web/hooks/reservations/use-reservation.ts`, `use-reservation-mutations.ts`, `apps/web/lib/validations/reservation-proof.ts`

**Interfaces:**
- Produces: `createReservation(venueId: string, body: CreateReservationRequest): Promise<ReservationResponse>` (sends `X-Venue-Id`), `getReservation(reference: string): Promise<ReservationResponse>`, `markReservationPaid(reference): Promise<ReservationResponse>`, `attachProof(reference, body: AttachProofRequest): Promise<ReservationResponse>`, `getProofUploadUrl(reference, body): Promise<UploadUrlResponse>`, `uploadFileToUrl(uploadUrl: string, file: File): Promise<void>` (plain `fetch` PUT, no credentials), `getReceiptUrl(reference): Promise<DownloadUrlResponse>`; admin (final URLs, venue in the path, no `X-Venue-Id`): `getPaymentSettings(venueId)` GET `/venues/{venueId}/payment-settings`, `putPaymentSettings(venueId, body)` PUT same, `getQrUploadUrl(venueId, body)` POST `/venues/{venueId}/payment-qr/upload-url`, `putPaymentQr(venueId, key)` PUT `/venues/{venueId}/payment-qr`, `listVenueReservations(venueId, query)` GET `/v1/venues/{venueId}/reservations`, `confirmReservation(reference)` POST `/v1/reservations/{reference}/confirm`, `rejectReservation(reference, body)` POST `.../reject`, `getManagedVenues()` GET `/v1/me/managed-venues`. Customer routes: `createReservation` POST `/v1/reservations`, `getReservation` GET `/v1/reservations/{reference}`, `markReservationPaid` POST `.../mark-paid`, `attachProof` PUT `.../proof`, `getProofUploadUrl` POST `.../proof/upload-url`, `getReceiptUrl` GET `.../proof/receipt-url`. Wrappers parse `ReservationErrorBody` from error responses into a typed `ReservationApiError` (extend `apps/web/lib/api/api-error.ts`). Hooks: `useReservation(reference)` (refetch every 30 s only while `AWAITING_PAYMENT` or `PAYMENT_SUBMITTED`, never in background tabs, stopping after three consecutive errors via the pure tested `pollInterval(status, consecutiveErrors)` helper), mutation hooks that invalidate it. Zod schema `reservationProofSchema` (at least one of `referenceNumber` trimmed 4 to 64 chars, or a file of image type under 5 MB).

- [ ] **Step 1:** Write failing tests for `reservationProofSchema` (`requires one of reference or file`, `rejects pdf`, `rejects over 5MB`, `trims reference`).
- [ ] **Step 2:** Implement; `npm run typecheck -w web && npm run test -w web` pass. Commit `feat(web): reservation api wrappers and hooks`.

---

### Task 10: Reserve flow in the web app

**Files:**
- Create: `apps/web/lib/booking/pending-selection.ts` (+ spec)
- Modify: `apps/web/components/site/venue/venue-page.tsx`, `selection-bar.tsx`, `mobile-booking.tsx`; sign-in return: `apps/web/components/auth/auth-form.tsx:92` (`router.replace("/dashboard")` becomes `router.replace(safeReturnTo ?? "/dashboard")`), `apps/web/lib/auth/google-oauth.ts` (its `callbackURL: "/dashboard"` is a **type literal**; widen it to accept the validated `returnTo`) and `google-oauth.test.mts` (update the assertion), `apps/web/app/(site)/sign-in/page.tsx`, `sign-up/page.tsx` (pass `returnTo` through)
- Create also: `apps/web/lib/auth/safe-return-to.ts` (+ `.test.mts`)

**Interfaces:**
- Consumes: `selectionToItems` (Task 5), `createReservation`, session from the existing auth client.
- Produces: `savePendingSelection(slug: string, date: string, cells: SelectedCell[]): void` and `readPendingSelection(): { slug: string; date: string; cells: SelectedCell[] } | null` using `sessionStorage` inside try/catch; `safeReturnTo(value: string | null | undefined): string | null` returns the value only if it is a path starting with `/venues/` (no `//`, no backslash, no control characters, no scheme, decoded form checked too), else `null`.
- Behavior: "Reserve" is enabled when the venue is `bookingReady`, a selection exists and `selectionToItems` returns no `errors` (remove `NEXT_PUBLIC_BOOKING_PREVIEW`). Signed out: save selection, go to `/sign-in?returnTo=${encodeURIComponent('/venues/' + slug + '?date=' + date + '&resume=1')}`. On return with `resume=1`, fetch fresh availability, drop cells no longer `available` and show a banner naming them, keep the rest, and let the player continue. Signed in: call `createReservation`, on success `router.push('/bookings/confirmed?ref=<reference>')`; on 409 show which court/time was taken, refetch availability, keep the other cells. The Open Play toggle appears only when the selection is one court and one consecutive block.

- [ ] **Step 1:** Write failing tests (`.test.mts`, pure helpers): `pending selection survives a round trip`, `safeReturnTo rejects https://evil.com, //evil.com, /\evil.com, javascript:, control characters and encoded variants`, `safeReturnTo accepts /venues/the-baseline-club?date=2026-12-01&resume=1 after an encode/decode round trip`, `resume drops taken cells and names them`, `open play option hidden for two courts and for a gap`.
- [ ] **Step 2:** Implement; typecheck, lint and `npm run test -w web` pass; manually verify signed-out reserve, sign-in return, conflict, and success in light and dark mode.
- [ ] **Step 3:** Commit `feat(web): real reserve flow with sign-in return`.

---

### Task 11: Reservation page (replaces the preview confirmation)

**Files:**
- Modify: `apps/web/components/site/booking/booking-confirmed-page.tsx`, `apps/web/app/(site)/bookings/confirmed/page.tsx` (read `ref`)
- Create: `apps/web/components/site/booking/payment-steps.tsx`, `proof-form.tsx`, `hold-countdown.tsx`, `reservation-status-banner.tsx`
- Delete: `apps/web/components/site/booking/add-to-calendar-button.tsx` leftovers only if unused; remove all sample-data imports

**Interfaces:**
- Consumes: `useReservation`, mutation hooks, `reservationProofSchema`.
- Behavior (copy is fixed): while `AWAITING_PAYMENT` show three numbered steps: "1. Pay using the QR below", "2. Tap 'I've paid' once you've paid", "3. Add your receipt screenshot or reference number"; beside the QR: "Your slot is held until {time}. After you pay, tap 'I've paid' to keep it." A live countdown (`hold-countdown.tsx`, takes `holdExpiresAt: string`) and a primary "I've paid" button. **At zero** (and while the status is still `AWAITING_PAYMENT` or `EXPIRED`) the countdown reads "Hold ended. If you've already paid, tap 'I've paid' and we'll keep your slot if it's still free", and the button stays visible; only an unpaid player is shown "expired, book again" once the server has returned `SLOT_TAKEN_AFTER_EXPIRY`. After the tap: "Payment submitted. The venue will confirm once they check their account." with the proof form (RHF + Zod; file input uploads via `getProofUploadUrl` then `uploadFileToUrl` then `attachProof`) and a note when no proof has been added yet. `CONFIRMED`: success state with items and total. `CANCELLED`: shows the reason. `EXPIRED`: "This reservation expired" with a link back to the venue. A 409 `SLOT_TAKEN_AFTER_EXPIRY` shows "This slot was taken. Please contact {venue name}" with the venue phone/email. Unknown or foreign reference shows the not-found page. Owner of the reference only.

- [ ] **Step 1:** Write failing tests for pure view-model helpers in `apps/web/lib/booking/reservation-view.ts` (`.test.mts`; no React Testing Library): `awaiting payment exposes the three steps and the primary action`, `countdown helper returns time left, then the hold-ended copy at zero while still showing the paid action`, `SLOT_TAKEN_AFTER_EXPIRY maps to the contact-venue message with phone and email`, `proof form helper requires one of file or reference`, `confirmed, cancelled (with reason) and expired map to their states`.
- [ ] **Step 2:** Implement with `@workspace/ui` primitives, light and dark mode; typecheck, lint and `npm run test -w web` pass; manual run of the full cycle using the dev upload route (no R2 needed) or R2.
- [ ] **Step 3:** Commit `feat(web): reservation page with manual payment steps`.

---

### Task 12: Minimal venue admin screen

**Files:**
- Create: `apps/web/app/(protected)/venue-admin/page.tsx`, `apps/web/components/venue-admin/` (`payment-settings-form.tsx`, `qr-upload.tsx`, `pending-reservations.tsx`, `reservation-review-dialog.tsx`), `apps/web/lib/validations/payment-settings.ts`
- Modify: `apps/web/components/dashboard/dashboard-sidebar.tsx` (link, shown only to users who manage a venue), dashboard stats (a "Awaiting verification" count)

**Interfaces:**
- Consumes: Task 9 admin wrappers and `getManagedVenues()` (Task 8b). The venue id always goes in the **path**, never in `X-Venue-Id`; the page defaults to the first managed venue and offers a selector when there are several. The sidebar link and dashboard badge render only when `getManagedVenues()` returns at least one venue.
- Behavior: form for `hourlyRate`, optional `eveningRate` and evening start time; QR upload with preview; tabs "Awaiting verification" (`PAYMENT_SUBMITTED`, rows marked "needs proof" when no proof) and "Held" (`AWAITING_PAYMENT`); each row shows player, slots, total, reference number and a "View receipt" action that fetches a signed URL on click; Confirm and Reject (reason optional) with confirm dialogs; handles the 409 from confirm (slot taken) with a clear message. Non-managers get the existing forbidden/not-found state.

- [ ] **Step 1:** Write failing tests for `paymentSettingsSchema` (`rejects zero or negative`, `evening rate optional`, `evening start 0 to 1439`) and for the list view-model (`marks needs proof when neither receipt nor reference`).
- [ ] **Step 2:** Implement; typecheck, lint and `npm run test -w web` pass; verify as a venue manager in light and dark mode; verify a non-manager cannot reach it.
- [ ] **Step 3:** Commit `feat(web): venue admin payments screen`.

---

### Task 13: Docs, env and owner setup

**Files:**
- Modify: `.env.example`, `apps/api/.env.example`, `apps/web/.env.example` (remove `NEXT_PUBLIC_BOOKING_PREVIEW`), `docs/BACKLOG.md` (delete the shipped lines: Reserve flow #7, Venue pages #8 partly, public slot endpoint, sign-in-to-book UX; note the new follow-ups: half-hour grid, per-court pricing, payment provider, notifications), `vercel.json` (a `crons` entry with `GET /api/backend/v1/internal/reservations/expire`; **do not put the secret in `vercel.json`**: Vercel sends `Authorization: Bearer $CRON_SECRET` from the env var). The sweep is not needed for correctness, so use a **daily** schedule (safe on any plan); owner confirms the plan tier before tightening it, and checks that `crons` works with the `services` config (if not, leave the sweep manual and note it in the PR) 
- Create: `docs/R2-SETUP.md` (owner checklist: account, private bucket, bucket-scoped API token, CORS rule allowing `PUT` from `http://localhost:3000` and the production origin, env var names)

- [ ] **Step 1:** Make the edits. Confirm `npm run build -w api` and `npm run build -w web` pass and `npm run test -w api` is green end to end (one lane only).
- [ ] **Step 2:** Commit `docs: reserve flow env, backlog and R2 setup`.

---

## Self-review notes

- Spec coverage: public reads (T3, T4, T5), rates (T1, T3, T8), reservation and two-stage hold (T1, T6, T7), proof and storage (T7), staff verification (T7, T12), Open Play rules (T6, T8), old endpoint (T6), sign-in return (T10), explicit payment instructions (T11), sweep and cron (T7, T13), owner setup (T13). Non-goals (My Bookings, cancel/reschedule, notifications, payments provider, half-hour UI) are absent.
- Types are defined once in Task 2 and Task 3, and names in later tasks match them.
