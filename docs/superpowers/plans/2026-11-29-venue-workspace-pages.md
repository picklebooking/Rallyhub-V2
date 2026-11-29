# Venue Workspace Pages Plan

**Goal:** Build the rest of the venue workspace shown in the design artifact (https://claude.ai/artifact/KXeK3YRVePYwi2grWGtU2X): Bookings, Calendar, Courts, Rates and hours, Open Play, Team. Overview, Payments and Settings already exist (plan `2026-11-29-venue-dashboard.md`). Correction to that plan: it deferred these pages as "no data"; that was wrong for several of them.

**Split:** Codex owns the API and the shared contracts for the backend items. Claude owns all UI in `apps/web`. One branch (`feat/venue-dashboard`), explicit-path commits, no pushes.

## Constraints

- Real data only; empty, loading and error states for every page; venue-local timezone everywhere; tokens and the workspace shell conventions from the dashboard plan (weights 700 headings, 500 labels, 400 body; Poppins via `font-sans`).
- Authorization on every endpoint: `assertCanManageVenue` for read and staff actions; OWNER-only where stated. Players and other-venue staff get 403.
- No new dependencies, no schema or migration changes. Use existing tables.
- Do not expose proof keys, QR URLs, join tokens or contact data beyond what the existing staff endpoints already return.
- API specs need `TEST_DATABASE_URL`; run with `R2_ENABLED=false`; stop and report if the DB is unavailable.

## Page status and ownership

| Page | Data today | Backend work (Codex) | UI (Claude) |
|---|---|---|---|
| Courts | `/courts` CRUD exists (needs `X-Venue-Id`) | none | list, add, rename, set Active/Maintenance/Inactive |
| Rates and hours | `/venues/:id/booking-settings` and `/payment-settings` exist | none | weekly hours, min/max duration, horizon, hourly and evening rate |
| Bookings | `/v1/venues/:id/reservations` (single status, unpaged) | B1 | filterable, searchable, paged list; open the existing review dialog |
| Calendar | per-day dashboard only | B2 | week view of the court timeline |
| Open Play | public list only (no private, no staff view) | B3 | day/week list with seats and visibility |
| Team | tenant-level members API, no shared types, not venue-scoped | B4 | member list, add by email, remove |

## Backend items for Codex (one task each, commit each, report each)

**B1 Bookings list.** Extend `GET /v1/venues/:venueId/reservations` additively: optional `from`/`to` (venue-local `YYYY-MM-DD`, matched on item start), `q` (reference, player name or email, case-insensitive contains), `page` (default 1) and `pageSize` (default 25, max 100), plus existing optional `status`. Order by earliest item start descending, then id. Response gains `total`, `page`, `pageSize`. Update the shared types and keep the existing Payments screen working (its calls pass no new params and must still get the same rows; if it relied on unpaged results, keep a high default only for it or tell me). Specs: filters, paging, search, 403 other-venue staff, no new PII.

**B2 Schedule range.** `GET /v1/venues/:venueId/schedule?from=YYYY-MM-DD&to=YYYY-MM-DD` (inclusive, max 14 days, `to >= from`, else 400) returning `{ timezone, days: { date, openWindow, courts: VenueDashboardCourt[] }[] }`, reusing the dashboard builders and `blockingScheduleWhere`. One query for the range, not one per day. Specs: range bounds, timezone day boundary, unswept expired hold absent, authorization.

**B3 Open Play (staff).** `GET /v1/venues/:venueId/open-play?from&to` (same date rules, max 14 days) returning games at that venue, including private ones, for confirmed Open Play bookings: `{ bookingId, start, end, court: { id, name }, capacity, confirmedSeats, isPublic, hostName }`. No join tokens, emails or seat rosters. Specs: includes private, excludes inactive and past-range, authorization.

**B4 Team.** Venue-scoped, with shared types (define and export them): `GET /v1/venues/:venueId/team` lists active memberships that grant access to this venue (tenant-wide and venue-scoped), each `{ id, name, email, role: "OWNER" | "STAFF", scope: "TENANT" | "VENUE" }`; `POST /v1/venues/:venueId/team` `{ email }` adds an existing user as venue-scoped `STAFF` (never creates users, 404 if no such user, 409 if already a member); `DELETE /v1/venues/:venueId/team/:memberId` deactivates a venue-scoped membership. Add and remove are OWNER-only (tenant-wide owner); STAFF can only list. Tenant-wide memberships cannot be removed here; the last active owner is never removable. Reuse the existing tenant-member service rules; do not weaken them. Specs: each rule above.

## UI order (Claude)

1. Courts and Rates and hours (no backend dependency). 2. Bookings (after B1). 3. Calendar (after B2). 4. Open Play (after B3). 5. Team (after B4). Each page lands with its sidebar entry, so the nav only ever lists pages that exist.
