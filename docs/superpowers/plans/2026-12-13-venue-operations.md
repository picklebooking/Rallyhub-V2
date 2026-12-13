# Venue Operations Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make venue-admin's Add booking, Open Play create/cancel, Team invites and roles, Pause/close, and Players work, in one PR.

**Architecture:** One additive Prisma migration, then one vertical slice per feature: NestJS service and repository with HTTP tests, a shared contract in `packages/shared/api`, then the Next.js hook and UI. All lifecycle and membership changes run under the existing court and tenant row locks.

**Tech Stack:** NestJS 11, Prisma 7 (Postgres), Better Auth, Next.js 16, TanStack Query, React Hook Form + Zod, `@workspace/ui`.

**Spec:** `docs/superpowers/specs/2026-12-13-venue-operations-design.md`. Review history, including implementation notes from the last round, is in the session scratchpad and summarized in the tasks below.

## Global Constraints

- Branch `feat/venue-operations`. Commit per task. Never add Claude attribution. Do not push unless asked.
- No `npm install`, no `prisma migrate` run by an agent. `npm run db:generate -w api` is fine.
- Every Prisma read and write is scoped by the tenant and venue resolved from the caller's membership; the only exception is accepting a team invite (scope comes from the stored invite). Each feature task has a tenant A against tenant B test.
- Controllers thin, business rules in services, Prisma in repositories, DTOs for every request, explicit return types, no `any`.
- Shared request and response types go in `packages/shared/api/*.d.ts`, imported type-only.
- DB tests use `describeIfDb` and `HttpFixtures` (`apps/api/src/test-support`). They skip without `TEST_DATABASE_URL`; a skipped test is reported as skipped, not passed.
- UI: `@workspace/ui` primitives, existing venue-admin components (`components/venue-admin/ui`), theme tokens only, light and dark, explicit `isPending` states, no horizontal scroll at 390px.
- Every mutation below writes an activity-log entry through `ActivityLogService` in the same transaction; new action names go in `activity-log.actions.ts` (and the web activity labels and shared action type if they enumerate actions).
- Verify per task: `npm run test -w api -- <pattern>`, `npm run test -w web`, `npm run typecheck -w api|web`.

## Review Focus

1. A double click or two tabs: accepting one invite twice, cancelling one game twice, creating two games on one slot. Expect one effect and a clear conflict, never two emails or two bookings.
2. Times across the venue's midnight and timezone: a game or booking in progress during close; "last visit" and the 30-day window for a venue in `Asia/Manila` viewed from another zone.
3. A person who was staff, then owner, then staff again: no unique-index error, no leftover access.
4. Walk-ins with the same name and no phone, `0917…` against `+63 917…`, and names that differ only in spacing or case.
5. An invite link opened by someone signed in as a different account: it must say which email it is for and change nothing.

Each is pinned by a test in its task (1: tasks 5, 6, 8; 2: tasks 3, 11; 3: task 9; 4: task 11; 5: tasks 8, 10).

---

### Task 1: Schema and migration

**Files:**
- Modify: `apps/api/prisma/schema.prisma`, `apps/api/src/activity-log/activity-log.actions.ts`, `packages/shared/api/activity-log.d.ts`

**Interfaces — Produces:**
- `Venue.bookingsPausedAt DateTime?`
- `CourtBooking.isVenueHosted Boolean @default(false)`, `CourtBooking.openPlayCancelledAt DateTime?`
- `model TeamInvite { id, tenantId, venueId, email String, role TenantRole, tokenHash String @unique, invitedById String?, expiresAt DateTime, acceptedAt DateTime?, revokedAt DateTime?, createdAt }`; `venue Venue @relation(fields: [venueId, tenantId], references: [id, tenantId], onDelete: Cascade)`; `invitedBy User?` `onDelete: SetNull`; `@@unique([venueId, email], where: { acceptedAt: null, revokedAt: null }, map: "TeamInvite_open_key")`; `@@index([tenantId, venueId])`; `@@index([invitedById])`
- Activity actions: `VENUE_PAUSED`, `VENUE_RESUMED`, `VENUE_CLOSED`, `OPEN_PLAY_HOSTED_CREATED`, `OPEN_PLAY_CANCELLED`, `TEAM_INVITE_CREATED`, `TEAM_INVITE_REVOKED`, `TEAM_INVITE_ACCEPTED`

- [ ] **Step 1:** Add the fields, model and actions above.
- [ ] **Step 2:** Run `npm run db:generate -w api && npm run typecheck -w api`. Expected: PASS.
- [ ] **Step 3:** Ask the owner to create the migration against their **local Docker database**, not the dev preview one their `.env` points at (`migrate dev` can ask to reset a database):

```bash
docker compose up -d postgres
cd apps/api
DATABASE_URL="<local URL from apps/api/.env.example, port 5433>" npx prisma migrate dev --name venue_operations
```

- [ ] **Step 4:** Read the generated `migration.sql`. Expected: only `ADD COLUMN`, `CREATE TABLE`, `CREATE INDEX`, `ADD CONSTRAINT`; the open-invite index has a `WHERE` clause.
- [ ] **Step 5:** Commit `feat(api): schema for venue operations`.

### Task 2: Venue lifecycle permissions

**Files:**
- Modify: `apps/api/src/venues/venues.service.ts`
- Test: `apps/api/src/venues/venues.service.spec.ts`, `venues.http.spec.ts`

- [ ] **Step 1: Failing tests** — `'refuses a status change from staff'` and `'refuses a status change from an owner'` (PATCH with `status` → 403, row unchanged); `'lets a platform admin set status'`; `'refuses venue delete from staff'` (403); `'lets the owner delete'`; other-tenant owner → 403.
- [ ] **Step 2:** Run `npm run test -w api -- venues`; expected FAIL on the staff cases.
- [ ] **Step 3:** In `update`, when `dto.status !== undefined && dto.status !== existing.status`, call `authorization.assertPlatformAdmin(actorId)`. In `delete`, use `authorization.assertCanEditTenant(actorId, existing.tenantId)`.
- [ ] **Step 4:** Run; expected PASS. Commit `fix(api): only platform admins change venue status, only owners delete`.

### Task 3: Pause, resume and close (API)

**Files:**
- Create: `apps/api/src/venues/venue-lifecycle.{controller,service,repository}.ts`, `venue-lifecycle.http.spec.ts`
- Modify: `venues.module.ts`, `reservations/reserve-in-tx.ts`, `reservations/reservation-types.ts`, `courts/courts.repository.ts` and `courts.service.ts`, `public/public.repository.ts` and its mapper, `venues.service.ts` (response), `packages/shared/api/{venues,public-venues}.d.ts`

**Interfaces — Produces:**
- `POST /v1/venues/:venueId/pause`, `POST /v1/venues/:venueId/resume` → 204
- `GET /v1/venues/:venueId/close-check` → `VenueCloseCheck = { paused: boolean; upcoming: number; holds: number; awaitingReview: number; canClose: boolean }`
- `POST /v1/venues/:venueId/close` body `{ confirmName: string }` → 204
- `VenueResponse.bookingsPausedAt: string | null`; `PublicVenueResponse.acceptingBookings: boolean`
- Reservation rejection `{ kind: 'BOOKINGS_PAUSED' }` → 409 "This venue is not taking online bookings right now."

All four routes use `assertCanEditTenant` on the venue's tenant.

- [ ] **Step 1: Failing tests** (names):
  - `'pause stops a new online booking but not a manual one'` (409 then 201)
  - `'a hold made before the pause can still submit payment'`
  - `'staff cannot pause, resume or close'`, `'owner of another tenant cannot'` (403)
  - `'close is refused while not paused'`, and one each for: a future confirmed booking, a booking that started one hour ago and ends in one hour, a live unpaid hold, a submitted payment (409, counts in `close-check`)
  - `'an expired hold does not block close'`
  - `'close requires the exact venue name'` (400)
  - `'close sets INACTIVE, hides the venue publicly, revokes open team invites'`
  - `'court creation on a closed venue is refused'` (409)
  - `'pause and an online booking racing leave either a booking made before the pause or a 409'`
- [ ] **Step 2:** Run `npm run test -w api -- venue-lifecycle`; expected FAIL.
- [ ] **Step 3:** Implement. Repository method `withVenueLocked<T>(venueId, tenantId, work)`: list court ids, `lockCourts`, then touch the tenant row (same statement as `withTenantLock`), re-list courts; if the set changed, throw and retry the **whole** transaction, at most 3 times, then 409. Blockers: `CourtSchedule` with `blockingScheduleWhere(now)` and `dateTimeVacant > now`, split by reservation status (no reservation or CONFIRMED → `upcoming`; live AWAITING_PAYMENT → `holds`; PAYMENT_SUBMITTED → `awaitingReview`), counting distinct reservations.
- [ ] **Step 4:** In `lockAndReserveCourts`, after the locked venue read: throw `BOOKINGS_PAUSED` when `bookingsPausedAt !== null`. Do not add the check to `lockAndReserveManual` or payment transitions. Court creation takes the tenant lock and rejects an `INACTIVE` venue.
- [ ] **Step 5:** Run; expected PASS (or skipped without a test DB; say which). Commit `feat(api): pause, resume and close a venue`.

### Task 4: Pause and close (web)

**Files:**
- Create: `apps/web/lib/api/venue-lifecycle.ts`, `hooks/venue-admin/use-venue-lifecycle.ts`, `components/settings/close-venue-dialog.tsx`, `lib/validations/close-venue.ts` + `.test.mts`
- Modify: `components/settings/{visibility-card,danger-zone-card,settings-workspace,settings-model}.tsx/ts`, `components/site/venue/{venue-page,venue-book-card}.tsx`

**Interfaces — Consumes:** Task 3 routes and fields. **Produces:** `closeVenueSchema(venueName: string)`.

- [ ] **Step 1:** Test `closeVenueSchema` rejects a different name, case difference and empty; accepts exact with outer spaces trimmed. Run `npm run test -w web`; expected FAIL, then implement; PASS.
- [ ] **Step 2:** "Accepting bookings" toggle: live for owners, `checked = bookingsPausedAt === null`; hidden controls (read-only text) for staff and inactive venues.
- [ ] **Step 3:** Close dialog: fetch `close-check` when opened; list what blocks; name field and destructive button enabled only when `canClose`; on success refetch venues.
- [ ] **Step 4:** Public venue page with `acceptingBookings === false`: notice "This venue is not taking online bookings right now." and no way to start checkout; availability stays visible; Open Play joining unaffected.
- [ ] **Step 5:** `npm run typecheck -w web && npm run test -w web`. Commit `feat(web): pause and close a venue`.

### Task 5: Venue-hosted games (API)

**Files:**
- Create: `apps/api/src/open-play/dto/create-hosted-game.dto.ts`, `hosted-game.repository.ts`, `hosted-game.http.spec.ts`
- Modify: `venue-open-play.{controller,service}.ts`, `open-play.module.ts`, `open-play.repository.ts`, `open-play.service.ts`, `reservations/reserve-in-tx.ts` (export `checkSlotAndPrice` or a slot-only `checkSlot`), dashboard item select, mapper and rules, `packages/shared/api/{open-play,venue-open-play}.d.ts`

**Interfaces — Produces:**
- `POST /v1/venues/:venueId/open-play` body `CreateHostedGameRequest = { courtId: string; start: string; durationHours: number; capacity: number; isPublic: boolean }` → `201 { bookingId: string }` (`assertCanManageVenue`)
- `OpenPlayListing.host: { name: string; isVenue: boolean }`
- `VenueOpenPlayGame` gains `isVenueHosted: boolean`; `hostName` is the venue name for hosted games
- `openPlayLiveScalars()` = flag, active, capacity, token, `openPlayCancelledAt: null`, and `OR: [{ userId: { not: null } }, { isVenueHosted: true }]`

- [ ] **Step 1: Failing tests:**
  - `'creates a hosted game that blocks the court'` (reservation CONFIRMED, total `0`, booking `totalPrice 0`, no seats, no guest name)
  - `'works on a venue with no hourly rate'`
  - `'rejects an overlap, a closure, outside opening hours, a past time, a court of another venue'`
  - `'two concurrent creates for one slot make one game'`
  - `'capacity below 2 or above the existing maximum is rejected'`
  - `'is listed publicly and joinable, host is the venue'`
  - `'a player game whose booker was deleted stays hidden'`
  - `'does not count in dashboard booking totals or revenue, does count in court hours'`
  - `'staff of another venue and another tenant get 403'`
- [ ] **Step 2:** Run `npm run test -w api -- hosted-game`; expected FAIL.
- [ ] **Step 3:** Implement: one transaction — `lockCourts`, bookable-court check, slot check with `alignment: 'STAFF'`, `skipLeadRules: true` and no rate requirement, reservation (`source: 'MANUAL'`, `userId: null`, `total: 0`), schedule, booking (`isOpenPlay: true`, `isVenueHosted: true`, token from the existing token helper), activity entry. Capacity bounds come from `open-play.rules.ts`.
- [ ] **Step 4:** Make every reader of `userId` on a live game handle null (join, roster, visibility, manage, listing mapper, reservation mapper), and update dashboard counts.
- [ ] **Step 5:** Run `npm run test -w api -- open-play venue-dashboard`; PASS. Commit `feat(api): venue-hosted open play games`.

### Task 6: Staff cancel and cancelled history (API)

**Files:**
- Modify: `open-play.controller.ts` or `venue-open-play.{controller,service}.ts`, `open-play-cancel.repository.ts`, `open-play.repository.ts`, `open-play.service.ts`, `venue-open-play.http.spec.ts`
- Create: `apps/api/src/mail/templates/open-play-cancelled-email.ts`

**Interfaces — Produces:**
- `POST /v1/venues/:venueId/open-play/:bookingId/cancel` → 204
- `VenueOpenPlayResponse.cancelled: VenueCancelledGame[]` where `VenueCancelledGame = Pick<VenueOpenPlayGame,'bookingId'|'start'|'end'|'court'|'hostName'|'isVenueHosted'> & { cancelledAt: string }`, same date range as `games`
- `openPlayCancelledEmail(input: { venueName: string; courtName: string; startsAt: string }): { subject; html; text }` matching the other templates

- [ ] **Step 1: Failing tests:**
  - `'player-booked: removes seats and token, keeps reservation, schedule, total and paid flag'`
  - `'venue-hosted: cancels the reservation and frees the court'`
  - `'emails each joined player once, not the booker's absent seat'`
  - `'second cancel is 409 and sends nothing'`
  - `'a cancelled game cannot be joined, listed, re-listed or enabled again'`
  - `'a started game cannot be cancelled'`
  - `'booker cancel stamps openPlayCancelledAt'`
  - `'cancelled list includes both kinds, excluded from games'`
  - `'bookingId of another venue or tenant is 404'`
- [ ] **Step 2:** Run; expected FAIL.
- [ ] **Step 3:** Implement under locks court → reservation → booking; read recipients inside the transaction, send after commit, swallow and log mail errors like reservation emails. `enable`, `setVisibility`, `loadOpenPlay` and both join paths reject when `openPlayCancelledAt` is set.
- [ ] **Step 4:** Run `npm run test -w api -- open-play`; PASS. Commit `feat(api): staff can cancel open play games`.

### Task 7: Open Play (web)

**Files:**
- Create: `apps/web/components/venue-admin/open-play/{create-game-dialog,cancel-game-dialog}.tsx`, `lib/validations/hosted-game.ts` + `.test.mts`
- Modify: `lib/api/venue-open-play.ts`, `hooks/venue-admin/use-venue-open-play.ts`, `open-play/{open-play-page,open-play-row-actions,open-play-table,open-play-model}.ts(x)`, `components/open-play/{open-play-intro,open-play-join-page}.tsx`, listing cards that show a host

**Interfaces — Consumes:** Tasks 5 and 6. **Produces:** `hostedGameSchema` → `CreateHostedGameRequest` fields; `GameTab` gains `"cancelled"`.

- [ ] **Step 1:** Test the schema (court required, date and time required, duration 1–24 whole hours, capacity within API bounds) and `inTab` for cancelled games. Run, implement, PASS.
- [ ] **Step 2:** Create-game dialog modelled on `bookings/manual-booking-dialog.tsx` (same court and time pickers), plus capacity and visibility. 409 messages shown as returned.
- [ ] **Step 3:** Row action "Cancel game" with a confirm dialog whose text differs for hosted ("frees the court") and player-booked ("the court stays booked"). Cancelled tab live.
- [ ] **Step 4:** Public copy: show the venue as host for hosted games; remove wording that every game is player-hosted.
- [ ] **Step 5:** typecheck and tests. Commit `feat(web): create and cancel open play games`.

### Task 8: Team invites (API)

**Files:**
- Create: `apps/api/src/tenant-member/team-invites.{controller,service,repository}.ts`, `team-invite.rules.ts` + spec, `team-invites.http.spec.ts`, `dto/create-team-invite.dto.ts`, `apps/api/src/mail/templates/team-invite-email.ts`
- Modify: `venue-team.controller.ts` (remove `POST`), `tenant-member.service.ts` (`create` → platform admin only), module, `packages/shared/api/venue-team.d.ts`, existing team and tenant-member specs

**Interfaces — Produces:**
- `GET /v1/venues/:venueId/team/invites` → `{ invites: TeamInviteSummary[] }`, `TeamInviteSummary = { id; email; role: 'OWNER'|'STAFF'; createdAt; expiresAt; expired: boolean }`
- `POST /v1/venues/:venueId/team/invites` `{ email, role }` → `{ invite: TeamInviteSummary; token: string; emailSent: boolean }`
- `POST .../invites/:inviteId/resend` → same shape; `DELETE .../invites/:inviteId` → 204
- `POST /v1/team-invites/preview` `{ token }` (anonymous) → `{ status: 'OPEN'|'EXPIRED'|'REVOKED'|'ACCEPTED'|'INVALID'; venueName?; businessName?; role?; email? }`
- `POST /v1/team-invites/accept` `{ token }` (signed in) → `{ venueId: string }`
- Token helpers: reuse `generateInviteToken` / `hashInviteToken`; lifetime 7 days
- Web link: `${WEB_ORIGIN}/team-invite/<token>` using the origin the reservation emails already use

- [ ] **Step 1: Failing tests:**
  - `'owner creates; staff and other-tenant owner get 403'`
  - `'stores only the token hash; list never returns it'`
  - `'a second create for the same email replaces the first link'`
  - `'two concurrent creates leave one open invite'`
  - `'a member of this venue or an owner is a conflict; staff of another venue can be invited'`
  - `'accept adds the membership with the stored role and venue, ignoring body fields'`
  - `'accept by a different email is 403 and changes nothing'`
  - `'accept twice adds one membership'`; `'an inactive membership is reactivated'`
  - `'expired, revoked, used, closed venue, inviter no longer owner → 409'`
  - `'create and resend on a closed venue are 409'`
  - `'POST venues/:id/team is gone; tenant-member create is 403 for an owner, works for a platform admin'`
- [ ] **Step 2:** Run `npm run test -w api -- team-invite tenant-member venue-team`; expected FAIL.
- [ ] **Step 3:** Implement with every write inside `withTenantLock`, rechecking owner and venue state inside it. Email match compares trimmed lowercase. Send the email after commit; `emailSent` reports the result.
- [ ] **Step 4:** Run; PASS. Commit `feat(api): team invitations`.

### Task 9: Roles and ownership (API)

**Files:**
- Modify: `venue-team.{controller,service}.ts`, `tenant-member.service.ts`, `venue-team.http.spec.ts`, `packages/shared/api/venue-team.d.ts`

**Interfaces — Produces:**
- `PATCH /v1/venues/:venueId/team/:memberId` `{ role: 'OWNER' | 'STAFF' }` → `VenueTeamMember`
- `VenueTeamMember.canChangeRole: boolean` (false for legacy tenant-wide staff)

- [ ] **Step 1: Failing tests:** `'promote creates one tenant-wide owner row and deactivates venue rows'`; `'demote leaves staff of this venue only'`; `'promote, demote, promote succeeds'`; `'last owner cannot be demoted'`; `'two owners demoting each other at once leaves one owner'`; `'tenant-wide staff are read only'`; `'generic tenant-member PATCH is 403 for an owner'`; `'member of another tenant is 404'`; `'staff cannot change roles'`.
- [ ] **Step 2:** Run; FAIL.
- [ ] **Step 3:** Implement inside `withOwnerLock`: find the destination row including inactive ones and reactivate it, never insert over it. Audit with `TEAM_MEMBER_ROLE_CHANGED`. Make generic update platform-admin only.
- [ ] **Step 4:** Run; PASS. Commit `feat(api): change team roles`.

### Task 10: Team (web) and invite page

**Files:**
- Create: `apps/web/app/(site)/team-invite/[token]/page.tsx`, `components/site/team-invite/team-invite-page.tsx`, `components/venue-admin/team/{pending-invites-card,change-role-dialog}.tsx`, `lib/team/invite-view.ts` + `.test.mts`
- Modify: `lib/api/venue-team.ts`, `hooks/venue-admin/use-venue-team.ts`, `team/{team-invite-form,team-page,members-card,role-guide}.tsx`, `lib/validations/venue-team.ts`, `app/robots.ts` (disallow `/team-invite`), sign-in/sign-up return path if it does not already accept `/team-invite/…`

**Interfaces — Consumes:** Tasks 8 and 9. **Produces:** `inviteView(preview, sessionEmail: string | null): 'sign-in' | 'wrong-account' | 'ready' | 'expired' | 'revoked' | 'accepted' | 'invalid'`.

- [ ] **Step 1:** Test every `inviteView` branch, including case-different email → `ready` and another email → `wrong-account`. FAIL, implement, PASS.
- [ ] **Step 2:** Invite form: email + role (Staff: this venue; Owner: whole business, with a warning line). After creating, show the link once with Copy, and say so when `emailSent` is false.
- [ ] **Step 3:** Pending invites with Resend and Revoke (owner only). Role menu on members, with a dialog naming the access gained or lost.
- [ ] **Step 4:** Accept page: `noindex`, `referrer: no-referrer`; `wrong-account` names the invited email and offers sign out; accept goes to `/venue-admin` and refetches venue access.
- [ ] **Step 5:** typecheck and tests. Commit `feat(web): team invitations and roles`.

### Task 11: Players (API)

**Files:**
- Create: `apps/api/src/players/players.{module,controller,service,repository}.ts`, `players.rules.ts` + `players.rules.spec.ts`, `players.http.spec.ts`, `dto/players-query.dto.ts`, `packages/shared/api/players.d.ts`
- Modify: `app.module.ts`, `packages/shared` index

**Interfaces — Produces:**
- `GET /v1/venues/:venueId/players?tab=all|frequent|recent|top&search=&page=&pageSize=` → `{ players: VenuePlayer[]; page; pageSize; total; stats: { totalPlayers; totalBooked: string; averageBookings: number; frequentPlayers }; timezone }`
- `VenuePlayer = { key: string; name: string; contact: string | null; bookings: number; totalBooked: string; lastVisit: string | null }`
- `GET /v1/venues/:venueId/players/export?tab=&search=` → CSV (reuses `csvCell`, `csvLocalDate`)
- Pure: `normalizePhone(raw: string): string`, `playerKey(row): string | null`, `groupPlayers(rows, now): VenuePlayer[]`, `selectPlayers(players, { tab, search, now }): VenuePlayer[]`

- [ ] **Step 1: Failing rule tests:**

```ts
expect(normalizePhone('0917 123-4567')).toBe(normalizePhone('+63 917 123 4567'));
expect(playerKey({ userId: null, guestName: ' Ana  Cruz ', guestPhone: null }))
  .toBe(playerKey({ userId: null, guestName: 'ana cruz', guestPhone: null }));
expect(playerKey({ userId: null, guestName: null, guestPhone: null })).toBeNull();
```
  Plus: a four-court reservation is 1 booking and 1 visit; a reservation with one schedule still running is not a visit; 4 visits in 30 days is frequent, 3 is not; blank `lastVisit` sorts last; equal names sort by key; `top` orders by total; same name, one with phone and one without, stay separate.
- [ ] **Step 2:** Failing HTTP tests: confirmed only; hosted excluded; stats ignore tab and search; pagination is stable; CSV starts formula-like names with an escape; staff of the venue 200, staff of another venue and another tenant 403, and no other venue's rows.
- [ ] **Step 3:** Run `npm run test -w api -- players`; FAIL.
- [ ] **Step 4:** Implement: repository selects the venue's `CONFIRMED` reservations without a venue-hosted booking (only the fields used); grouping, filtering and paging in the pure functions. Phone digits: strip non-digits, leading `0` → `63`.
- [ ] **Step 5:** Run; PASS. Commit `feat(api): venue players list`.

### Task 12: Players (web)

**Files:**
- Create: `apps/web/lib/api/players.ts`, `hooks/venue-admin/use-venue-players.ts`
- Modify: `components/venue-admin/players/{players-page,players-stats,players-table,players-toolbar}.tsx`

**Interfaces — Consumes:** Task 11.

- [ ] **Step 1:** Columns Player, Contact, Bookings, Total booked, Last visit; Tier and Credits gone. Tabs live; search debounced with `use-debounced-value`; `PaginationBar`; Export CSV follows tab and search; loading, empty, no-match and error states.
- [ ] **Step 2:** typecheck and tests. Commit `feat(web): players page`.

### Task 13: Add booking on Overview

**Files:**
- Modify: `apps/web/components/venue-admin/overview/{overview-header,overview-page}.tsx`

- [ ] **Step 1:** Replace the disabled button with one that opens `ManualBookingDialog` (same `courts`, `timezone`, `defaults={{ date: today }}` as `bookings-page.tsx:226`), disabled until the venue has a timezone and an active court. Confirm `use-manual-booking.ts` invalidates the dashboard query; add it if not.
- [ ] **Step 2:** typecheck. Commit `feat(web): add a booking from the overview`.

### Task 14: Docs and full verification

- [ ] **Step 1:** Update `docs/BACKLOG.md` (shipped items), `README.md` if it describes the team add flow, and `apps/web/PRODUCT.md`'s not-built list.
- [ ] **Step 2:** Run `npm run lint && npm run typecheck && npm run test -w web && npm run test -w api && npm run build`. Report passes, failures and skipped DB tests. Commit.
- [ ] **Step 3:** In the browser against the owner's local app: each new control once, light and dark, and at 390px. Say what was not checked.
- [ ] **Step 4:** Tell the owner the migration must be applied to each deployed database (`npm run db:migrate:deploy`, or the Vercel build does it).
