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

- A dedicated create path, not the manual-booking endpoint. It reuses the same
  court locks, alignment, opening-hour and closure checks, and writes a
  confirmed manual reservation with zero at both money levels (reservation and
  court booking), no guest name, no booker and no booker seat. Reservation and
  game are written in one transaction. The court needs no configured rate.
- New column `CourtBooking.isVenueHosted` (default false). A game is "live" when
  it has a booker or is venue-hosted. A player-booked game whose booker deleted
  their account stays hidden.
- Every seat is open to players. Seats are free in the app; venues collect any
  fee themselves, since per-seat pricing is not built.
- The shared Open Play contract gains a host field (name and whether it is the
  venue), used on discovery, the join page and the staff list. Copy that says
  games are player-hosted, and any roster that assumes a booker seat, is updated.
- Hosted reservations still occupy the court and count in utilization. They are
  excluded from booking counts, revenue and the Players page.

### Cancel a game

Owner or venue staff, only before the game starts.

- New column `CourtBooking.openPlayCancelledAt` is terminal. A cancelled game
  cannot be joined, shown, re-listed, managed or enabled again, including
  through the existing enable endpoint.
- Player-booked game: in one transaction, stamp the column, delete the seats,
  clear the join token and set visibility to link only. The court booking,
  schedule, totals and payment are untouched. `isOpenPlay` stays true, so the
  game remains in history.
- Venue-hosted game: the same, and the reservation is cancelled and the court
  freed (lock order court, reservation, booking).
- Recipients are read inside the transaction; emails are sent after it, best
  effort.
- Cancelling an already cancelled game is a conflict, not a second email.
- Recorded in the activity log.

The booker's own cancel flow keeps its rules; it now also stamps
`openPlayCancelledAt`.

### Cancelled tab

Its own query: games with `openPlayCancelledAt` set, whatever the schedule or
reservation state, with no join token needed. They are left out of Upcoming,
Needs players, Past and the live stats. Games cancelled before this release are
not backfilled.

## 3. Team

### Invitations

- "Add teammate" becomes "Invite teammate" for everyone, with or without an
  account. Both existing direct-add routes (venue team and tenant members) stop
  adding members for owners; only platform admins keep the tenant-member one.
- New table `TeamInvite`: tenant, venue, normalized email, role, unique token
  hash, inviter, expiry (7 days), accepted and revoked times, with a
  `(tenantId, venueId)` index. Same token handling as owner invites.
- The link is emailed. The owner also sees it once after creating, to copy.
- One open invite per email and venue (partial unique index on rows that are
  neither accepted nor revoked). Creating or resending over an expired or open
  one revokes it in the same transaction.
- Accepting is authorized by the token, since the invitee has no membership yet.
  Tenant, venue and role come only from the stored invite, and the signed-in
  email must match it.
- Create, accept, resend, revoke and venue close all run under the tenant lock.
  Create and resend recheck there that the caller is still an owner and the venue
  is not closed.
- "Already a member" means a business-wide membership or one for this venue, so
  staff at one venue can accept an invite to another.
- Accept rechecks: not expired, revoked or used; venue not closed; inviter still an
  owner. It claims the invite, adds or reactivates the membership and writes the
  audit entry together. Accepting when already a member just uses up the invite.
- Only owners can invite, resend or revoke.

### Roles and ownership

- A staff membership belongs to one venue. A person can be staff at several
  venues through separate invites. Existing tenant-wide staff are left as they
  are and shown read only.
- An owner can make a teammate an owner, or make another owner staff of the
  venue being viewed. To transfer ownership: make them owner, then step down.
- Promoting creates the business-wide owner membership, or reactivates and
  updates an inactive one, and deactivates that person's venue memberships.
  Demoting deactivates the business-wide one and adds or reactivates the venue
  staff one. Existing rows are reused, never duplicated. The dialog says which
  venues access is gained or lost.
- The generic tenant-member update route is refused for owners, so these rules
  and the read-only tenant-wide staff cannot be bypassed. Platform admins keep
  it.
- The last owner can never be demoted or removed.
- All of this runs under the tenant lock and is written to the activity log.

## 4. Pause and close

### Lifecycle permissions

The general venue update no longer changes `status`, and deleting a venue
becomes owner only. Today venue staff can do both. Platform admins keep the
ability to set status, which is also the only way to reopen a closed venue.

### Locking

Pause, resume and close lock all the venue's court rows in the same sorted order
that booking and payment writes already use, then take the tenant lock. Holding
it, they list the courts again; if the set has changed, the transaction restarts.
Court creation takes the tenant lock and rechecks that the venue is not closed.
A venue with no courts is covered by the tenant lock alone. Online booking
re-reads the pause flag and venue status after it holds the court lock.

### Pause and resume

- New column `Venue.bookingsPausedAt`. Owner only, on an active venue.
- While paused, players cannot start a new online booking. The venue stays
  listed and its page says it is not taking online bookings.
- Still allowed: staff manual bookings, staff-hosted games, joining existing
  games, and paying for or recovering a reservation made before the pause.
- The API enforces it; the page notice is only a courtesy.

### Close

- Owner only, on a paused venue.
- Blocked by: any occupancy that ends after now (including games in progress and
  old schedules with no reservation), live unpaid holds, and payments awaiting
  review. One check both lists the counts in the dialog and guards the close.
- Confirmed by typing the venue name.
- Sets status `INACTIVE`, which already removes it from search and booking.
  Records are kept. Open team invites for the venue are revoked.

## 5. Players

A read-only list built from existing reservations; no new table. Venue scoping
is applied before grouping, totals and export.

- One booking is one reservation, however many courts it holds. Only confirmed
  reservations count; venue-hosted ones are excluded.
- A visit is a booking whose latest schedule end has passed.
- Identity, in separate namespaces: user id; otherwise normalized walk-in phone;
  otherwise normalized walk-in name. Walk-ins are never merged with accounts.
  Phone numbers are compared as digits, with a leading 0 and +63 treated as the
  same; names are trimmed, single-spaced and case-insensitive. Reservations
  whose account was deleted (no user, no guest name) are left out.
- Columns: player, contact, bookings, total booked, last visit. "Total booked"
  is the sum of reservation totals, including equipment and unpaid counter
  bookings, so it is not labelled as money received. Tier and Credits are
  removed.
- Last visit is the latest visit's end, in venue time; blank if none yet.
- Frequent: 4 or more visits in the rolling last 30 days. Recent: any visit in
  that window. Top spenders: all players ordered by total booked.
- Order: last visit newest first with blanks last (Top spenders: total booked
  first), then name, then the identity key, so pages are stable.
- Stats (total players, total booked, average bookings, frequent players) cover
  the whole venue and ignore tabs and search.
- Search by name, email or phone filters the grouped players. Server-side
  pagination. Export CSV covers the whole filtered set and reuses the booking
  export's formula escaping.
- Visible to the venue's owners and staff.

## Data isolation

Every new read and write resolves the tenant and venue from the session's
membership, except accepting a team invite, which resolves them from the stored
invite. `TeamInvite` has a composite `(venueId, tenantId)` foreign key to
`Venue`. Each item gets a test where tenant A tries to read or change tenant B's
data, and a same-tenant other-venue test where staff are involved.

## Database

One migration: `TeamInvite`, `Venue.bookingsPausedAt`,
`CourtBooking.isVenueHosted`, `CourtBooking.openPlayCancelledAt`. All additive.
The owner generates and applies it; the exact command is given in the plan.

## Left to the builder

Endpoint names, component layout within the existing venue-admin style, and
email wording.
