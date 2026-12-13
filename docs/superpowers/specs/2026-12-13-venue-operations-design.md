# Venue operations: design

Date: 2026-12-13. Branch: `feat/venue-operations`. One PR.

## Why

Venue owners and staff hit dead controls in daily use. This closes the P1 items
from `docs/FEATURE-AUDIT-2026-12-13.md`, except Revenue: Add booking on
Overview, Open Play create and cancel, team invitations and roles, pause and
close a venue, and the Players page.

## Not in this PR

Revenue page, online payments, booking cancel and reschedule, per-seat pricing
and skill levels, turning an existing booking into Open Play from the UI, player
tiers and credits, tenant-wide staff, reopening a closed venue.

## Approaches

The product choices were picked by the owner on 2026-12-13:

| Question | Picked | Other option |
|---|---|---|
| Create game | Venue-hosted games, no booker | Only convert existing bookings |
| Staff cancel a player's game | Keep the court booked | Cancel the whole booking |
| Team invites | Email invitations | Existing accounts only |
| Close a venue with upcoming bookings | Block until none remain | Cancel them all |

Delivery: the owner asked for one PR. Five smaller PRs would be easier to
review; the mitigation is one commit series per item, each passing tests.

## 1. Add booking on Overview

The button opens the existing `ManualBookingDialog` for the selected venue, and
the dashboard refetches after a booking is saved. No API change.

## 2. Open Play

### Create a venue-hosted game

Owner or venue staff pick a court, date, start time, duration, capacity and
visibility (public or link only).

- It is stored as a confirmed manual reservation with a zero total, so it blocks
  the court the same way any booking does, with the same conflict, hours and
  closure checks.
- New column `CourtBooking.isVenueHosted` (default false). Today a game is only
  "live" if it has a booker; it becomes: has a booker, or is venue-hosted. A
  player-booked game whose booker deleted their account stays hidden.
- Every seat is open to players. There is no booker seat.
- Seats are free in the app. Venues collect any fee themselves, since per-seat
  pricing is not built.
- The host shown to players is the venue's name.
- Venue-hosted games do not count as player bookings or revenue.

### Cancel a game

Owner or venue staff, only before the game starts.

- Player-booked game: seats and the join link are removed; the court booking
  and its payment are untouched.
- Venue-hosted game: the reservation is cancelled and the court is freed.
- Joined players get an email (best effort, like booking emails).
- New column `CourtBooking.openPlayCancelledAt` feeds the Cancelled tab, which
  also lists games cancelled by their booker.
- Recorded in the activity log.

The booker's own cancel flow is unchanged.

## 3. Team

### Invitations

- "Add teammate" becomes "Invite teammate" for everyone, with or without an
  account. Nobody gets access without accepting.
- New table `TeamInvite`: tenant, venue, email, role, hashed token, inviter,
  expiry (7 days), accepted and revoked times. Same token handling as owner
  invites.
- The link is emailed. The owner also sees it once after creating, to copy.
- Accepting needs a signed-in account whose email matches the invite. A new
  person signs up first and returns to the link.
- Pending invites are listed with Resend (issues a new link, ends the old one)
  and Revoke.
- One open invite per email and venue. Only owners can invite, resend or revoke.

### Roles and ownership

- Staff are limited to one venue. Owners have the whole business.
- An owner can make a teammate an owner, or make another owner staff of this
  venue. To transfer ownership: make them owner, then step down.
- The last owner can never be demoted or removed.
- Changes run under the existing owner lock and are written to the activity log.

## 4. Pause and close

### Pause

- New column `Venue.bookingsPausedAt`. Owner only.
- While paused, players cannot start a new online booking. The venue stays
  listed and its page says it is not taking online bookings.
- Still allowed: staff manual bookings, staff-hosted games, joining existing
  games, and paying for a hold made before the pause.
- The API enforces it; the page notice is only a courtesy.

### Close

- Owner only. Requires the venue to be paused, with no upcoming booking, live
  hold or payment awaiting review. The dialog says what is still in the way.
- Confirmed by typing the venue name.
- Sets status `INACTIVE`, which already removes it from search and booking.
  Records are kept. Pending team invites for the venue are revoked.

## 5. Players

A read-only list built from existing bookings; no new table.

- A player is a signed-in booker, or a walk-in grouped by phone number (by name
  when there is no phone).
- Columns: player, contact, bookings, total spent, last visit. Tier and Credits
  columns are removed because nothing backs them.
- Counts confirmed bookings only. Last visit is the latest past booking.
- Stats: total players, revenue from players, average bookings, frequent players
  (4 or more bookings in the last 30 days).
- Tabs: All, Frequent, Recent 30 days, Top spenders. Search by name, email or
  phone. Server-side pagination. Export CSV.
- Visible to the venue's owners and staff.

## Data isolation

Every new read and write resolves the tenant and venue from the session's
membership. `TeamInvite` has a composite `(venueId, tenantId)` foreign key to
`Venue`. Each item gets a test where tenant A tries to read or change tenant B's
data.

## Database

One migration: `TeamInvite`, `Venue.bookingsPausedAt`,
`CourtBooking.isVenueHosted`, `CourtBooking.openPlayCancelledAt`. All additive.
The owner generates and applies it; the exact command is given in the plan.

## Left to the builder

Endpoint names, component layout within the existing venue-admin style, and
email wording.
