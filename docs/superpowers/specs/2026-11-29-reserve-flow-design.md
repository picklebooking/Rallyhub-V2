# Reserve flow, slices 1 and 2: real venues, availability and manual-payment booking

Date: 2026-11-29. Status: draft for approval.

Sources: the 2026-11-29 audit (Claude + Codex), `docs/BACKLOG.md`, and the booking-integrity design (`2026-11-07-booking-integrity-design.md`).

## Intent and why

Today the player-facing web app is a polished prototype. The marketplace, venue page, slot grid and confirmation page all run on sample data (`SAMPLE_VENUES`, `sample-availability.ts`). The API has a solid booking endpoint (`POST /v1/booking/create-booking`) that the web app never calls. The goal is to connect them so a real player can browse real venues, pick real free slots, reserve, pay, and have an admin confirm, for a **closed beta**.

Payment is deliberately manual and temporary. The venue admin uploads a bank or e-wallet QR. The player pays outside the app, taps "I've paid", and attaches proof. The admin checks their bank and confirms. Online payment (provider, webhooks, refunds) is a later slice and is out of scope here.

## Goals

1. Anonymous visitors can browse venues, courts and per-day availability from the database.
2. A signed-in player can reserve several slots (multiple courts, non-contiguous hours) in one reservation. All slots are saved or none are.
3. The reservation shows a total from the venue's hourly rate and the venue's QR. The player taps "I've paid" and attaches proof (receipt screenshot or reference number).
4. A venue admin can upload the QR, set the rates, and see and resolve pending payments in one minimal screen.
5. The confirmation page loads a saved reservation. It no longer reads the URL or sample data.
6. Sign-in is required only at "reserve". After sign-in the player returns to the same venue, date and selected slots.

## Non-goals

- Online payment, payment provider, webhooks, refunds, reconciliation.
- My Bookings page, cancel or reschedule, owner calendar, notifications (email or push). These are slice 3.
- Full owner onboarding and venue, court, rules and membership UI (slice 4). The admin screen here is the minimum the beta needs.
- Ratings, reviews, map geolocation, amenities and court-type data. The marketplace UI keeps sections that depend on them hidden or labelled until real data exists (see Open decisions).
- Open Play changes. Open Play bookings keep working through the existing endpoint.
- Holidays, scheduled closures, per-court hours.

## Anti-goals

- A slot must never be double-booked, including under concurrent reservations or while a payment is pending.
- A receipt must never be readable by anyone except the booker and staff of that venue.
- Do not ship fake data that looks real. Anything still sample must be removed or clearly marked.
- Do not weaken the existing booking rules (hours, horizon, alignment, duration, court status, ownership).

## Constraints

- npm-workspaces monorepo. Follow `AGENTS.md` and `CLAUDE.md`: thin NestJS controllers, services, repositories with Prisma only in repositories, DTOs, explicit return types, no `any`. Web uses React Hook Form + Zod, the shared Axios client, TanStack Query hooks, `@workspace/ui` primitives, light and dark mode, theme tokens.
- HTTP contracts live in `packages/shared` and are imported type-only as `@workspace/shared`.
- The API resolves the current venue from the subdomain or an `X-Venue-Id` header (`TenantContextMiddleware`, `@CurrentVenue()`). The web app has no per-venue subdomain yet, so it must send `X-Venue-Id`. Public reads should be addressable by venue slug.
- Do not run `npm install` or Prisma migrations without the owner. Provide exact commands. Schema changes go through the migration-writer flow, never hand-written SQL.
- Production runs on Vercel (serverless). Anything that needs a timer or cron must work there.
- Rate limits are per instance and in memory today. New anonymous endpoints must not be trivially expensive.

## Approaches

The grid allows multi-slot, multi-court selection, but the existing endpoint books one court, one start and one duration.

- **A. Reservation record grouping bookings (chosen).** A new `Reservation` owns status, total, hold and payment proof, and has one or more `CourtBooking` rows. A new endpoint creates all bookings in one transaction. One QR transfer maps to one reservation and one admin verification. Cost: a migration, and moving payment state off `CourtBooking.isPaid`.
- **B. One booking per call, web loops.** No new entity, but it can half-succeed and produces several payments to verify for one transfer. Rejected.
- **C. One court, one consecutive block per reservation.** Smallest, but it breaks the designed multi-select grid and forces separate payments for two courts. Rejected.

Storage for QR images and receipts: **Cloudflare R2** via the S3 API with short-lived signed URLs (my call, chosen for cost; Vercel Blob was the lower-effort alternative). The owner has no Cloudflare account yet, so the plan includes an owner-run setup checklist.

## Design

### Phase 1: public reads and availability

- Anonymous endpoints (`@AllowAnonymous()`, versioned) for venue list (active venues only), venue by slug, courts of a venue, and **availability** for a venue and local date.
- Availability returns, per court, a list of slots with a state: `available`, `booked`, `held` (pending payment), `closed` (outside hours or court maintenance), `past`. It is computed from the venue's booking rules, existing schedules, and court status in the venue's timezone, using the same rule code as booking validation so grid and server cannot disagree. It also returns the rate that applies to each slot.
- Public responses expose only public fields (no tenant internals, emails or user data).
- `Venue` gains `hourlyRate` and optional `eveningRate` with an `eveningStartsAtMinute` (default 17:00) and a currency fixed to PHP. Rates are validated and editable through the existing venue update path and the admin screen.
- Contracts for all of the above go in `packages/shared`.
- The web marketplace and venue page read this data through TanStack Query hooks and `lib/api` wrappers. `SAMPLE_VENUES`, `sample-availability.ts`, `sample-venue-details.ts` are deleted or reduced to what still lacks real data.

### Phase 2: reservation, payment states and storage

- New `Reservation` model: id, reference, user, venue, status (`AWAITING_PAYMENT`, `PAYMENT_SUBMITTED`, `CONFIRMED`, `CANCELLED`, `EXPIRED`), total, `holdExpiresAt`, payment proof (reference number text and an optional receipt object key), timestamps for submitted, confirmed and rejected, and the staff user who confirmed or rejected with an optional reason. `CourtBooking` gets a nullable `reservationId`. Existing bookings (including Open Play) keep working: the old endpoint creates a reservation of one.
- Slot blocking: a slot is blocked while its reservation is `AWAITING_PAYMENT` (until `holdExpiresAt`), `PAYMENT_SUBMITTED` (no expiry), or `CONFIRMED`. The overlap check in `reserveCourt` must treat these as blocking and ignore `CANCELLED` and `EXPIRED`.
- **Two-stage hold.**
  1. On create, the reservation is `AWAITING_PAYMENT` with a short hold (default 30 minutes, a constant to be configurable later).
  2. When the player taps "I've paid", it becomes `PAYMENT_SUBMITTED` and the hold has no expiry, so a slow admin cannot cost a paying player their slot.
  3. The player then attaches proof (receipt screenshot or reference number). Either is enough. A tap with no proof is allowed and the admin list marks it "needs proof".
  4. An admin confirms (`CONFIRMED`) or rejects (`CANCELLED`, slot freed, optional reason shown to the player).
- Expiry on serverless: expired holds are ignored at read time and at overlap-check time (`holdExpiresAt < now` means not blocking), and a status sweep marks them `EXPIRED` lazily (on reads and a scheduled Vercel cron as a backstop). Correctness must not depend on the sweep running.
- Endpoints: create reservation (batch, all-or-nothing), get my reservation by reference, mark paid, attach proof, get signed upload URL for proof, get signed download URL for proof (booker or staff only), list pending reservations for a venue (staff), confirm and reject (staff), set and fetch venue QR (upload URL for staff, public-to-signed-in view of QR on a reservation).
- Storage sits behind a small interface with an R2 implementation and an in-memory fake for tests. Uploads go browser-to-R2 through short-lived presigned PUTs. Receipts are private. Limits: image types only, max size (default 5 MB), and one proof object per reservation (replacing it deletes the old key).
- Authorization reuses the existing tenant and venue role checks. "Staff of the venue" means a member with a role that can already manage that venue's bookings or settings.

### Phase 3: web wiring

- Browse and venue pages use real data. The selection bar becomes a real CTA gated by a signed-in session. The `NEXT_PUBLIC_BOOKING_PREVIEW` flag is removed.
- Signed-out "reserve" sends the player to sign-in with a return URL carrying the venue, date and selection. After sign-in the selection is restored, revalidated against fresh availability, and any now-taken slots are shown and dropped before continuing.
- Conflict handling: if the create call returns that a slot was taken, show which one, refresh availability, and keep the rest of the selection.
- Confirmation page `/bookings/confirmed` becomes a reservation page keyed by reference: summary, status, hold countdown while `AWAITING_PAYMENT`, QR and total, "I've paid" button, proof form (React Hook Form + Zod; file upload and reference number), and the resulting states (submitted, confirmed, rejected with reason, expired).
- **Explicit payment instructions (owner requirement).** While `AWAITING_PAYMENT` the page shows numbered steps: 1) pay using the QR, 2) tap "I've paid", 3) add a receipt screenshot or a reference number. Beside the QR it says "Your slot is held until [time]. After you pay, tap 'I've paid' to keep it." The countdown is always visible, and "I've paid" is the primary action. After the tap, the page says whether proof is still needed. A late tap (hold expired, slots still free) is accepted; if the slots were taken, the page shows "this slot was taken, contact the venue" with the venue's contact details.
- The player-facing reservation page is the only place a player sees their reservation in this slice (reachable from the confirmation redirect and a link in the account menu to the most recent one is optional). A full My Bookings list is slice 3.

### Phase 4: minimal admin screen

- Under `app/(protected)`, a venue admin page with: rates, QR upload, and a list of reservations in `PAYMENT_SUBMITTED` (and `AWAITING_PAYMENT` as a secondary tab), each showing player, slots, total, proof (reference number and a receipt viewer using a signed URL), and Confirm and Reject buttons. A dashboard badge shows the count awaiting verification.
- It must work in light and dark mode and use `@workspace/ui` primitives.

## Open decisions and calls made

- Currency is PHP only; amounts stored as `Decimal(10,2)` like `totalPrice`. (My call.)
- Hold length defaults to 30 minutes, as a code constant. (My call.)
- Which venue roles may confirm payments: the roles that can already manage that venue's settings. (My call; the builder should confirm against `authorization/`.)
- Marketplace fields without data (rating, review count, amenities, court type, map pin position, "today's slots" chips): show only what exists. Hide rating, reviews and map pins until real data exists; derive "today's slots" from availability. (My call; the builder should flag anything that makes the page look broken.)
- Rejection and cancellation always free the slot.

### Calls made after the builder check (all mine; the owner can overrule)

**Old endpoint, legacy rows and Open Play**
- The old `POST /v1/booking/create-booking` delegates to the new reservation creation, as a reservation of one in `AWAITING_PAYMENT` with the venue's rate. It must not become a way to skip payment.
- Existing bookings with `reservationId = null` are treated as legacy-confirmed: they keep blocking slots, and there is no data backfill. Every new booking has a reservation.
- Open Play in this slice is limited to a **single-booking reservation**. The Open Play option is offered only when the selection is one court and one consecutive block. This removes the partial-cancel problem: cancelling an Open Play booking cancels its whole reservation.
- An Open Play booking is listed in discovery and joinable only when its reservation is `CONFIRMED` (or legacy, null reservation). `enableOpenPlay` is allowed only on a `CONFIRMED` or legacy booking. The Open Play repository and its specs change only for this status filter.

**Hold expiry and money edge cases**
- "I've paid" after `holdExpiresAt` but before the sweep runs is accepted only if every slot is still free, re-checked under the court lock. Otherwise it is refused with a message telling the player to contact the venue. Refunds are out of scope, and the venue handles it by hand.
- Mark-paid and Confirm both re-run the overlap check under the court lock. They do not just flip a status.
- An admin may Confirm a reservation from `AWAITING_PAYMENT` (for example cash at the venue), and may Confirm one whose hold has expired only if its slots are still free.

**Venue readiness**
- `hourlyRate` and the QR are nullable. A venue is reservable only when both are set. Availability returns a `bookingReady: false` flag, create-reservation fails with a "venue not ready" error, and the venue page shows "Online booking isn't available yet". Existing venues start not ready.
- The evening rate falls back to `hourlyRate` when unset. A reservation that crosses the evening boundary is priced per hour.

**Grid granularity**
- The beta grid is **hourly**. Availability returns on-the-hour start slots that satisfy the venue's rules. A venue with `HALF_HOUR` alignment or a 6:30 opening still has those rules enforced by the server, but the UI offers on-the-hour starts only (a 6:30 opening shows 7:00 as the first slot). Half-hour UI is a later change.
- Open Play slots keep their own `openplay` state in the grid (a booked slot with a joinable session), alongside `available`, `booked`, `held`, `closed` and `past`.

**Roles**
- "Staff" means an active `OWNER` or `STAFF` member, tenant-wide or for that venue, as `hasVenueManagerMembership` already checks.

## What is left to the builder

Exact route names and DTO shapes, the Prisma field names and migration, how availability is computed efficiently for a day (queries per venue and date), the structure of the shared contract types, the admin page layout details, the cron mechanism for the sweep, and the test split (unit, HTTP and integration specs, following the existing `*.http.spec.ts` and integration patterns).

## Owner tasks (not code)

- Cloudflare account, R2 bucket, API token and CORS rule. Env vars to add to `apps/api/.env` and `.env.example`: `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_BUCKET`, and the public web origin for CORS.
- Run the Prisma migration when the plan says so.
