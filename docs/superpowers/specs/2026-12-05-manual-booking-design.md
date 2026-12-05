# Manual (walk-in) booking, bookings filters and calendar cancelled toggle: design

Status: approved by the owner on 2026-12-05. Equipment rentals and payment integration are out of scope.

## Intent and why

Venues take walk-in and phone bookings but the admin dashboard cannot record them: "Manual booking" (Bookings) and "Add booking" (Calendar) are disabled stubs. Three smaller stubs in the same area are also unwired: the Bookings court filter, the "Completed" KPI and Export CSV, plus the Calendar "Show cancelled" toggle.

## Goals

- A venue manager can create a confirmed booking for a guest from Bookings or Calendar.
- The Bookings court filter, Completed KPI and Export CSV work.
- Calendar "Show cancelled" shows cancelled bookings.

## Non-goals

- Player lookup or linking a guest to an account (owner decision: keep it simple, guest name and phone only).
- Emails or notifications to guests.
- Payment integration, equipment rentals, Players roster, the Rates booking-rules and auto-confirm settings, the waiver.
- Editing or cancelling manual bookings beyond what existing reservation flows already do.

## Anti-goals

- Manual bookings must never create a double booking: the same lock-then-recheck occupancy path and closure checks as player bookings.
- No second copy of pricing or availability logic.

## Approaches considered

1. **Reuse `lockAndReserveCourts` with a "manual" mode** (chosen): same lock order, overlap check, closure check and pricing; skip the owner-user lock, hold limit, VENUE_NOT_READY QR requirement and player-facing rules (notice and advance window); create the reservation CONFIRMED with guest fields.
2. A separate manual write path: duplicates the occupancy and pricing rules and risks drift. Rejected.
3. Create a placeholder user per guest: pollutes users and auth. Rejected.

## Design

### Schema (migration-writer, owner runs the migration)

- `Reservation`: add `source` enum `ReservationSource { ONLINE, MANUAL }` default `ONLINE`; `guestName String?`, `guestPhone String?`.
- `CourtBooking.userEmail` becomes optional (guest has none). Builder to check every reader of `userEmail` (mapper, emails, open play) for null safety.
- `userId` is already nullable on both models.

### API

- `POST /v1/venues/:venueId/reservations/manual` (manager only via `ReservationAccessService.assertManager`). Body DTO in `packages/shared`: `courtId`, `start`, `durationHours`, `guestName` (required, trimmed, max 100), `guestPhone` (optional, max 32), `paidAtCounter` (boolean). Single court, single slot per request (v1).
- Created `CONFIRMED`, `confirmedAt = now`, `resolvedById = actor`, `holdExpiresAt = null`, `isPaid = paidAtCounter`, total from `priceBooking`. Still requires the venue `hourlyRate`.
- Enforced: court bookable, valid timezone, no overlap with live schedules, no venue closure overlap, start is not in the past. Skipped: min-notice and max-advance rules, payment QR requirement, hold limit.
- Errors reuse the existing `SLOT_TAKEN` and `RULE_VIOLATION` bodies.
- No emails.
- `GET venues/:venueId/reservations`: add optional `courtId` query (filter reservations having a booking on that court). Response player falls back to `guestName` / `guestPhone` when there is no user, and rows gain `source`.
- `GET venues/:venueId/reservations/export`: same filters as the list, no paging, returns `text/csv` (reference, status, player/guest, phone, court(s), date, start, end, total, paid, source). Manager only. Must neutralise spreadsheet formula injection (prefix cells starting with `=`, `+`, `-`, `@`).
- Completed KPI: a `completed=true` filter on the reservations list (confirmed, every slot ended), read through `total` for the current month, the same pattern the page already uses for "confirmed this month".
- `GET venues/:venueId/schedule`: add `includeCancelled` (boolean, default false). When true, cancelled reservation schedules are returned as items with a cancelled status and never count toward occupancy or availability.

### Web

- One `ManualBookingDialog` (React Hook Form + Zod in `lib/validations/`, TanStack mutation hook in `hooks/venue-admin/`, Axios wrapper in `lib/api/venue-admin.ts`). Fields: court, date, start time, duration, guest name, phone, "paid at counter". Opened from Bookings "Manual booking" and Calendar "Add booking"; Calendar can prefill court and time. Success invalidates the `venue-reservations` and schedule queries.
- Remove the `ComingSoon` wrappers on the controls that become live. Keep Share on Calendar as is.
- Bookings: court filter select (real courts), Completed KPI real value, Export CSV button downloading the endpoint with current filters. Manual bookings show a "Manual" marker and the guest name.
- Calendar: "Show cancelled" switch controls `includeCancelled`; cancelled blocks render muted and non-interactive. Light and dark mode with theme tokens.

## Constraints

Follow `AGENTS.md` and `CLAUDE.md`: thin controllers, DTOs, explicit return types, Prisma only in repositories, shared contracts type-only from `@workspace/shared`, shadcn primitives from `@workspace/ui`, no `npm install` or migrations run by the agent, no Claude attribution in commits or PRs.

## Left to the builder

Exact file layout, the dialog's visual layout (match existing dialogs and `block-style`), the CSV column order, how cancelled blocks look, and tests (Jest HTTP and repository specs for the manual endpoint including concurrency against a player hold; `.test.mts` for web view helpers).
