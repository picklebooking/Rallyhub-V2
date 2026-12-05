# Activity Log Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Record every staff and owner mutation (and sensitive reads) in an append-only activity log, shown on a new Activity page with filters, CSV export and, later, an archive.

**Architecture:** One `ActivityLog` table written by `ActivityLogService.record(tx, actor, entry)` inside the same Prisma transaction as each change. Repositories that already own a transaction take an `audit` callback that runs inside it with the locked rows. The list/export API is tenant-scoped with a server-side venue-scope predicate. Phase 3 adds an `ActivityLogArchive` table and a bounded mover job on the existing `CRON_SECRET` route pattern.

**Tech Stack:** NestJS, Prisma (Postgres), Jest, Next.js App Router, TanStack Query, Axios, Zod, `@workspace/ui` shadcn components, `@workspace/shared` types.

**Spec:** `docs/superpowers/specs/2026-12-05-activity-log-design.md` (read its "Review resolutions" and "Owner decisions" sections; the latter wins on conflict). Review of the spec: `docs/superpowers/plans/2026-12-05-activity-log-review-codex.md`.

## Global Constraints

- Immutability is app-level only: no update or delete route, repository method or DTO for `ActivityLog` / `ActivityLogArchive`. No DB triggers, no hash chain, no advisory lock (owner decision). The archive mover is the only code that deletes from `ActivityLog`.
- `tenantId` is nullable (null = platform event, visible to platform admins only). No foreign keys from the log tables to any other table.
- `action` is a TypeScript const union, not a Postgres enum.
- Log insert happens inside the business transaction; if it throws, the change rolls back. Failed or denied requests are never logged. Player-side actions are never logged.
- Lock order is unchanged: user, sorted courts, reservation rows; the audit insert is a plain insert last. Resolve the actor (name, email, role) before opening the transaction, never inside it.
- Privacy: no tokens, storage keys, signed URLs, QR keys or account numbers in any column. Guest phone stored masked (last 4 digits). Free text (reasons, notes) truncated to 200 chars. `before`/`after` hold changed allowlisted fields only.
- Do not run `npm install` or Prisma migrations. Edit `schema.prisma`, run `npm run db:generate`, and tell the owner the exact `prisma migrate dev` command (use the migration-writer agent).
- Commit messages: conventional commits, **no Claude attribution lines** (repo memory rule). Only one lane runs Jest at a time.
- Frontend: `@workspace/ui` primitives, theme tokens, light and dark, `isPending` handled, Zod in `lib/validations`, Axios wrapper in `lib/api`, hook in `hooks/venue-admin`.
- CSV export row cap is 5000 via an injectable settings class; truncation signalled with the `X-Truncated: true` header; cells go through the existing `csvCell`.

## Review Focus

1. **Audit failure rolls back the change.** For each instrumented transaction, forcing the audit insert to throw leaves no reservation/court/member change behind (Tasks 6, 7, 9–12).
2. **Scope cannot be widened by input.** A venue-scoped staff member passing another venue's `venueId`, no `venueId`, or asking for export gets only their own venues' rows; tenant-level and platform entries never appear for them (Tasks 4, 5).
3. **CSV safety.** Actor names, summaries and entity labels beginning with `=`, `+`, `-`, `@` are neutralised; phones appear masked, never raw (Task 5).
4. **Entries outlive their subjects.** After the actor is removed or renamed and the venue is soft-deleted, old entries still show the snapshot name, role and venue label (Tasks 3, 4).
5. **Race losers are not logged.** A confirm that loses to a competing reject (`INVALID_TRANSITION`) writes no entry; hold expiry logs only rows it actually changed (Tasks 6, 13).

## Lanes (execution)

Task 1–3 are sequential foundation (one lane). After Task 3: Lane A = Tasks 4, 5, 8 (read side and web); Lane B = Tasks 6, 7; Lane C (Phase 2) = Tasks 9–13 after Phase 1 merges; Phase 3 = Tasks 14–16. Interfaces blocks below are the contract between lanes.

---

# Phase 1: Foundation, money, bookings, team, page, export

### Task 1: Schema and shared types

**Files:**
- Modify: `apps/api/prisma/schema.prisma`
- Create: `packages/shared/api/activity-log.d.ts`
- Modify: `packages/shared/index.d.ts`

**Interfaces:**
- Produces (shared, type-only):
  - `ActivityActorRole = 'OWNER' | 'STAFF' | 'PLATFORM_ADMIN' | 'SYSTEM'`
  - `ActivityLogEntry = { id: string; seq: string; tenantId: string | null; venueId: string | null; actorId: string | null; actorName: string; actorEmail: string | null; actorRole: ActivityActorRole; action: string; entityType: string; entityId: string | null; entityLabel: string | null; summary: string; before: Record<string, unknown> | null; after: Record<string, unknown> | null; metadata: Record<string, unknown> | null; createdAt: string }`
  - `ListActivityLogQuery = { venueId?: string; actorId?: string; action?: string; category?: ActivityCategory; entityType?: string; from?: string; to?: string; cursor?: string; limit?: number; includeArchived?: boolean }`
  - `ListActivityLogResponse = { items: ActivityLogEntry[]; nextCursor: string | null }`
  - `ActivityCategory = 'BOOKINGS' | 'PAYMENTS' | 'TEAM' | 'VENUE' | 'OPEN_PLAY' | 'SYSTEM'`
- Produces (prisma): model `ActivityLog` with fields exactly as in the spec's Schema section minus `prevHash`/`hash`; `seq BigInt @default(autoincrement()) @unique`; `id String @id @default(uuid())`; `createdAt DateTime @default(now())`; `before/after/metadata Json?`; `tenantId String?`; indexes `(tenantId, seq desc)`, `(tenantId, venueId, seq desc)`, `(tenantId, actorId, seq desc)`, `(tenantId, action, seq desc)`, `(entityType, entityId)`.

- [ ] **Step 1:** Add the `ActivityLog` model to `schema.prisma` (no relations, no `@relation`, no `onDelete`), and the shared types file; re-export from `packages/shared/index.d.ts` next to the other `./api/*` exports.
- [ ] **Step 2:** Run `npm run db:generate` and `npm run typecheck -w api`. Expected: PASS.
- [ ] **Step 3:** Use the migration-writer agent to produce the migration command; print it for the owner. Do not run it.
- [ ] **Step 4: Commit** `feat(api): add activity log schema and shared types`.

### Task 2: Catalog and redaction helpers

**Files:**
- Create: `apps/api/src/activity-log/activity-log.actions.ts`, `activity-log.redact.ts`
- Test: `apps/api/src/activity-log/activity-log.redact.spec.ts`, `activity-log.actions.spec.ts`

**Interfaces:**
- Produces:
  - `ACTIVITY_ACTIONS` const object and `type ActivityAction`; one key per action in the spec catalog plus the review additions (`TENANT_CREATED`, `OWNER_INVITE_REDEEMED`, `TEAM_MEMBER_SCOPE_CHANGED`, `TEAM_MEMBER_REACTIVATED`, `VENUE_ACTIVATED`, `ACTIVITY_LOG_ARCHIVED`). `OPEN_PLAY_CANCELLED` is **not** included.
  - `ACTION_CATEGORY: Record<ActivityAction, ActivityCategory>` and `ACTION_LABEL: Record<ActivityAction, string>` (human label).
  - `maskPhone(phone: string | null | undefined): string | null`
  - `truncateText(value: string | null | undefined, max?: number): string | null` (default 200)
  - `changedFields<T extends Record<string, unknown>>(before: T | null, after: T | null, allow: readonly (keyof T & string)[]): { before: Record<string, unknown> | null; after: Record<string, unknown> | null }` returning only allowlisted keys whose values differ (deep-equal via `JSON.stringify` on normalised values; `Date` as ISO).

- [ ] **Step 1: Write failing tests:** `maskPhone('+639171234567')` returns `'••••4567'`; `maskPhone('12')` returns `'••••'`; `maskPhone('')`/`null` returns `null`; `truncateText('a'.repeat(300))` has length 200 ending `…`; `changedFields({a:1,b:2,secret:'x'},{a:1,b:3,secret:'y'},['a','b'])` returns `{before:{b:2},after:{b:3}}` and never contains `secret`; every `ActivityAction` has a category and a label.
- [ ] **Step 2:** Run `npm run test -w api -- activity-log` → FAIL (modules missing).
- [ ] **Step 3:** Implement the three helpers and the catalog.
- [ ] **Step 4:** Run `npm run test -w api -- activity-log` → PASS.
- [ ] **Step 5: Commit** `feat(api): add activity action catalog and redaction helpers`.

### Task 3: Repository, service, module, actor snapshot

**Files:**
- Create: `apps/api/src/activity-log/activity-log.types.ts`, `activity-log.repository.ts`, `activity-log.service.ts`, `activity-log.module.ts`
- Modify: `apps/api/src/app.module.ts`
- Test: `activity-log.service.spec.ts`, `activity-log.integration.spec.ts` (DB-backed, follow `reservations.integration.spec.ts`)

**Interfaces:**
- Produces:
  - `type ActivityActor = { userId: string | null; name: string; email: string | null; role: ActivityActorRole }`
  - `type ActivityEntryInput = { tenantId: string | null; venueId?: string | null; action: ActivityAction; entityType: string; entityId?: string | null; entityLabel?: string | null; summary: string; before?: Record<string, unknown> | null; after?: Record<string, unknown> | null; metadata?: Record<string, unknown> | null }`
  - `type AuditBuilder<S> = (state: S) => ActivityEntryInput` (callback a transactional repository invokes with its locked/updated rows)
  - `ActivityLogService.resolveActor(userId: string, tenantId: string | null, venueId?: string | null): Promise<ActivityActor>`: reads the user row and membership; role precedence PLATFORM_ADMIN, then tenant-wide OWNER, then STAFF; not run inside a transaction.
  - `ActivityLogService.systemActor(): ActivityActor` (`SYSTEM`, name `System`)
  - `ActivityLogService.record(tx: Prisma.TransactionClient, actor: ActivityActor, entry: ActivityEntryInput): Promise<void>`: applies `truncateText` to `summary`/`entityLabel`, inserts one row.
  - `ActivityLogModule` exports `ActivityLogService`; imported by feature modules that audit.

- [ ] **Step 1: Write failing tests:** service spec: `record` inserts exactly the fields given, truncates a 300-char summary; `resolveActor` returns OWNER for tenant-wide owner, STAFF for venue-scoped member, PLATFORM_ADMIN for platform admin. Integration spec: a transaction that records then throws leaves zero rows; an entry written for a user later removed still reads back with the original `actorName` and `actorRole` (Review Focus 4). Use a per-test unique `tenantId` in every assertion (audit rows are permanent and fixtures cleanup does not touch them).
- [ ] **Step 2:** Run `npm run test -w api -- activity-log` → FAIL.
- [ ] **Step 3:** Implement. Repository exposes only `insert(tx, row)` plus the read queries added in Task 4. Register `ActivityLogModule` in `AppModule`.
- [ ] **Step 4:** Run `npm run test -w api -- activity-log` → PASS (integration suite reported as skipped if `TEST_DATABASE_URL` is unset; say so, do not call it passing).
- [ ] **Step 5: Commit** `feat(api): add activity log service and recorder`.

### Task 4: Visibility and list API

**Files:**
- Create: `apps/api/src/activity-log/activity-log-access.service.ts`, `activity-log.controller.ts`, `dto/list-activity-log.dto.ts`
- Modify: `apps/api/src/authorization/authorization.repository.ts` (add `getActivityScope`), `activity-log.repository.ts`, `activity-log.service.ts`, `activity-log.module.ts`
- Test: `activity-log.http.spec.ts` (follow `venue-closures.http.spec.ts` harness), `activity-log-access.service.spec.ts`

**Interfaces:**
- Produces:
  - `type ActivityScope = { kind: 'ALL_TENANTS' } | { kind: 'TENANT'; tenantId: string; venueIds: 'ALL' | string[] }`
  - `AuthorizationRepository.getActivityScope(userId: string, tenantId: string): Promise<ActivityScope | null>`: platform admin gives `ALL_TENANTS`; tenant-wide member gives `venueIds: 'ALL'` (includes tenant-level rows and rows with null venue); venue-scoped member gives their active venue ids (only rows whose `venueId` is in the list; tenant-level rows excluded); no membership gives `null` (403).
  - Route `GET /v1/tenants/:tenantId/activity-log` returning `ListActivityLogResponse`; order `seq desc`; `cursor` is the last `seq` as a string; `limit` default 50, max 100; `from`/`to` are ISO instants; `category` expands to the actions in `ACTION_CATEGORY`.
  - `ActivityLogRepository.list(scope: ActivityScope, tenantId: string, filter: ListFilter): Promise<ActivityLogEntry[]>` always ANDs the scope predicate; a `venueId` filter outside the scope yields empty, never widens.
  - `GET /v1/tenants/:tenantId/activity-log/filters` returning `{ actors: {id,name}[]; venues: {id,name}[] }` limited to scope.

- [ ] **Step 1: Write failing HTTP tests:** owner sees tenant + venue rows; tenant-wide staff same; venue-scoped staff sees only their venue (own `venueId` ok, other venue's `venueId` returns empty, no filter excludes the other venue and tenant-level rows); other tenant's user gets 403; pagination (`limit=2` over 5 rows gives `nextCursor`, second page continues, last page `nextCursor: null`); empty log returns `{ items: [], nextCursor: null }`; filters (`actorId`, `category`, `from`/`to`) narrow results; `/filters` lists only in-scope venues and actors. Every query asserts scope in the SQL result, not in the response shape alone.
- [ ] **Step 2:** Run `npm run test -w api -- activity-log` → FAIL.
- [ ] **Step 3:** Implement. `seq` serialised as string everywhere. Never add a mutating route to this controller.
- [ ] **Step 4:** Run `npm run test -w api -- activity-log` → PASS.
- [ ] **Step 5: Commit** `feat(api): add scoped activity log list endpoint`.

### Task 5: CSV export

**Files:**
- Create: `apps/api/src/activity-log/activity-log-csv.ts`, `activity-log-export-settings.ts`
- Modify: `activity-log.controller.ts`, `activity-log.service.ts`, `activity-log.repository.ts`, `apps/api/src/reservations/reservation-csv.ts` (export `localTime` helper if reused; otherwise leave)
- Test: `activity-log-csv.spec.ts`, extend `activity-log.http.spec.ts`

**Interfaces:**
- Consumes: `csvCell`, `csvLocalDate` from `reservation-csv.ts`; `ActivityScope` from Task 4; `ActivityLogService.record`.
- Produces:
  - `buildActivityLogCsv(rows: ActivityLogEntry[], timezone: string | null): string` with header `Time,Actor,Role,Action,Subject,Venue,Summary,Before,After` (time as `YYYY-MM-DD HH:mm` in the venue timezone from `metadata.venueTimezone` when present, otherwise UTC with a `Z` suffix; Before/After as compact JSON string).
  - `ActivityLogExportSettings.limit` getter returning 5000 (injectable, like `ReservationExportSettings`).
  - Route `GET /v1/tenants/:tenantId/activity-log/export` with the same filters; sets `Content-Type: text/csv; charset=utf-8`, `Content-Disposition` `activity-log-<tenant>-<date>.csv`, `X-Truncated: true` when capped.
  - Writes `ACTIVITY_LOG_EXPORTED` (metadata: filters and returned row count) inside a transaction **before** the CSV is returned; if that insert fails, the request fails.

- [ ] **Step 1: Write failing tests:** formula-injection: an actor named `=cmd` and a summary starting `+1` are prefixed with `'`; export respects scope (venue-scoped staff gets only own-venue rows); cap: with a settings override of 2 and 3 matching rows, the body has 2 data rows and the `X-Truncated` header; every export call adds exactly one `ACTIVITY_LOG_EXPORTED` row; a forced insert failure returns an error and no CSV.
- [ ] **Step 2:** Run the tests → FAIL.
- [ ] **Step 3:** Implement; reuse `csvCell` for every cell, including JSON diff strings.
- [ ] **Step 4:** Run the tests → PASS.
- [ ] **Step 5: Commit** `feat(api): add activity log CSV export`.

### Task 6: Instrument bookings and payments (Tier 1)

**Files:**
- Modify: `apps/api/src/reservations/reservations.repository.ts` (`createManual`), `reservation-transitions.repository.ts` (`mutate`), `reservation-payments.service.ts` (`resolve`, `receiptUrl`, `exportCsv`), `reservations.service.ts` / `manual-reservation.service.ts`, `reservations.module.ts`, `apps/api/src/venues/venue-payment-settings.repository.ts` and `venue-payment-settings.service.ts`, `venues.module.ts`
- Test: extend `manual-reservations.http.spec.ts`, `reservation-payments.http.spec.ts`, plus a new `reservation-audit.integration.spec.ts`

**Interfaces:**
- Consumes: `ActivityLogService.resolveActor/record`, `AuditBuilder<S>`, `changedFields`, `maskPhone`.
- Changes: `createManual(args, audit: AuditBuilder<{ reservationId: string; ... }>, actor: ActivityActor)` and `ReservationTransitionsRepository.mutate(id, mutation, expectedStatus, audit?: { actor: ActivityActor; build: AuditBuilder<{ before: ReservationRecord; after: ReservationRecord }> })`. `audit` is **required** when `mutation.kind` is `confirm` or `reject` (type-enforce with an overload) and absent for player kinds (`mark-paid`, `proof`).
- Actions: `RESERVATION_MANUAL_CREATED` (after: court names, start/end ISO, total, guest name, masked phone; entityLabel = reference); `PAYMENT_CONFIRMED`; `PAYMENT_REJECTED` (reason truncated); `PAYMENT_SETTINGS_UPDATED`, `PAYMENT_QR_UPDATED` (changed fields only, never keys); `RECEIPT_VIEWED` (inserted in its own short transaction before the signed URL is returned; metadata: reservation reference); `RESERVATIONS_EXPORTED` (filters and row count, inserted before returning the CSV). `receiptUrl` is audited only when the caller is venue staff, not the booker.

- [ ] **Step 1: Write failing tests:** manual create writes one entry with the actor snapshot and masked phone; forcing `record` to throw leaves no reservation, bookings or schedules (Review Focus 1); confirm writes `PAYMENT_CONFIRMED` with before/after status; two confirms racing: the loser gets `INVALID_TRANSITION` and writes **no** entry (Review Focus 5); reject records the reason; receipt by booker writes nothing, by staff writes `RECEIPT_VIEWED`; reservations CSV export writes `RESERVATIONS_EXPORTED`; payment-settings update logs changed fields without the QR key.
- [ ] **Step 2:** Run `npm run test -w api -- reservation` and `-- venue-payment` → FAIL.
- [ ] **Step 3:** Resolve the actor in the service before calling the repository; pass the builder into the repository so it runs with the locked rows inside the existing transaction, after the mutation and before commit. Keep BUSY/conflict mappings intact: audit failures must not be mapped to `BUSY`.
- [ ] **Step 4:** Run the same commands, then `npm run test -w api` once → PASS. Report DB-backed suites as skipped if `TEST_DATABASE_URL` is unset.
- [ ] **Step 5: Commit** `feat(api): log bookings, payment decisions and payment settings`.

### Task 7: Instrument team, invites and tenants (Tier 2)

**Files:**
- Modify: `apps/api/src/tenant-member/tenant-member.repository.ts` (extend `LockedMembershipStore`), `tenant-member.service.ts`, `venue-team.service.ts`, `apps/api/src/owner-invites/owner-invites.repository.ts` and service, `apps/api/src/tenant/tenant.repository.ts` and `tenant.service.ts`, the three module files
- Test: extend `tenant-member.http.spec.ts`, owner-invites and tenant specs

**Interfaces:**
- Consumes: Task 3 contracts.
- Changes: `LockedMembershipStore` gains `audit(entry: ActivityEntryInput): Promise<void>` bound to the open transaction and the already-resolved actor; the last-owner and duplicate-scope checks stay untouched.
- Actions: `TEAM_MEMBER_ADDED`, `TEAM_MEMBER_REACTIVATED`, `TEAM_MEMBER_REMOVED`, `TEAM_MEMBER_ROLE_CHANGED`, `TEAM_MEMBER_SCOPE_CHANGED` (a PATCH changing `venueId` records it against the old venue with the new venue in `after`; a PATCH changing both writes two entries); `OWNER_INVITE_CREATED`/`_REVOKED` (tenantId null); `OWNER_INVITE_REDEEMED` (one entry with tenant, venue, courts in `after`, attributed to the new tenant); `TENANT_CREATED` (tenantId = new tenant id, actor platform admin), `TENANT_UPDATED`, `TENANT_STATUS_CHANGED`, `TENANT_DELETED` (soft delete: before/after status). Tenant repository methods become transactions that include the audit insert.

- [ ] **Step 1: Write failing tests:** each action above writes exactly one entry with correct actor role and venue; last-owner removal still rejected and writes nothing; forced audit failure rolls back a member add, an invite redemption (tenant, membership and venue all gone) and a tenant status change; entries for a removed member survive with the snapshot (Review Focus 4); invite entries have `tenantId: null` and are invisible to tenant users, visible to platform admins (extend Task 4 scope test).
- [ ] **Step 2:** Run `npm run test -w api -- tenant-member` (then owner-invites, tenant) → FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Run the same commands → PASS.
- [ ] **Step 5: Commit** `feat(api): log team, invite and tenant changes`.

### Task 8: Activity page, export button, nav item

**Files:**
- Create: `apps/web/lib/api/activity-log.ts`, `apps/web/hooks/venue-admin/use-activity-log.ts`, `apps/web/lib/validations/activity-log.ts`, `apps/web/app/(protected)/venue-admin/activity/page.tsx`, `apps/web/components/venue-admin/activity/activity-page.tsx`, `activity-filters.tsx`, `activity-table.tsx`, `activity-diff.tsx`
- Modify: `apps/web/components/venue-admin/shell/nav-config.ts` (add `{ label: "Activity", path: "/venue-admin/activity", icon: HistoryIcon }` under "Manage")
- Test: `apps/web/lib/validations/activity-log.test.mts`

**Interfaces:**
- Consumes: Task 4/5 routes and shared types; tenant id from the same source other venue-admin hooks use (`use-venue-admin.ts`).
- Produces:
  - `fetchActivityLog(tenantId: string, query: ListActivityLogQuery): Promise<ListActivityLogResponse>`, `fetchActivityFilters(tenantId)`, `exportActivityLog(tenantId, query): Promise<{ blob: Blob; truncated: boolean }>`
  - `useActivityLog(tenantId, filters)` as `useInfiniteQuery` keyed by the filters, `getNextPageParam: (p) => p.nextCursor ?? undefined`.
  - `activityFiltersSchema` (Zod): optional ISO `from`/`to` with `from <= to`, `category` among `ActivityCategory`, uuid `venueId`/`actorId`.
- Page behaviour: intro pattern per CLAUDE.md; filter bar (date range, person, category, venue); table columns time (viewer timezone via `use-viewer-time-zone`), actor name plus role badge, action label, subject, venue, summary; row expands to a before/after diff of changed fields; "Load more"; `Export CSV` button honouring current filters and showing a toast when `truncated`; skeleton for `isPending`, empty state, error state; light and dark via tokens. The include-archived toggle is added in Task 16, not here.

- [ ] **Step 1: Write failing test:** `activityFiltersSchema` accepts empty input, rejects `from` after `to`, rejects a non-uuid `venueId`.
- [ ] **Step 2:** Run `node --test` via the repo's web test command (`npm run test -w web`) → FAIL.
- [ ] **Step 3:** Implement schema, API wrappers, hook, components, route (use `requireVenueWorkspace()` like the Team page) and the nav item. Check the shadcn MCP for any missing primitive (badge, collapsible, date-range) before hand-building; ask the owner before running `shadcn add`.
- [ ] **Step 4:** Run `npm run test -w web`, `npm run typecheck -w web`, `npm run build -w web` → PASS. Then start the app and check the page in light and dark mode with a venue-scoped and an owner account; report what was and was not checked.
- [ ] **Step 5: Commit** `feat(web): add activity log page with filters and CSV export`.

---

# Phase 2: Venue configuration events

Each task below follows the Task 6 pattern: actor resolved first, builder invoked inside the existing or new transaction, a forced-insert-failure test per boundary, scope visible in the list.

### Task 9: Venues, images, booking settings, activation

**Files:** Modify `apps/api/src/venues/venues.service.ts`, `venue-images.service.ts`, `venue-booking-settings.repository.ts` and service, `venue-activation.repository.ts`, `venues.module.ts`; tests alongside the existing venue specs.

**Interfaces:** Actions `VENUE_CREATED`, `VENUE_UPDATED`, `VENUE_DELETED`, `VENUE_IMAGE_UPDATED`, `VENUE_IMAGE_REMOVED`, `BOOKING_SETTINGS_UPDATED`, `BOOKING_SETTINGS_RESET`, `VENUE_ACTIVATED`. Every entry stores `metadata.venueName` and `metadata.venueTimezone` snapshots. `activateIfReady(tx, venueId, audit)` must run inside the initiating transaction (court create/update, payment/QR update) and emit `VENUE_ACTIVATED` only when status actually changed PENDING to ACTIVE. Upload-URL routes are not logged; image storage cleanup stays outside the transaction.

- [ ] **Step 1:** Write failing tests: each action writes one entry; activation entry appears exactly once and only on the real transition; forced failure rolls back the venue update; image update logs changed field names, not storage keys.
- [ ] **Step 2:** `npm run test -w api -- venue` → FAIL. **Step 3:** Implement. **Step 4:** same command → PASS. **Step 5: Commit** `feat(api): log venue configuration changes`.

### Task 10: Courts

**Files:** Modify `apps/api/src/courts/courts.service.ts`, `courts.repository.ts` (or equivalent), `courts.module.ts`; extend the courts specs.

**Interfaces:** Actions `COURT_CREATED`, `COURT_UPDATED` (changed fields: name, setting, status, rates), `COURT_DELETED`; entityLabel = court name; the activation call from Task 9 is shared.

- [ ] **Step 1:** Write failing tests including rollback on forced failure and an update with no real change writing no entry. **Step 2:** `npm run test -w api -- courts` → FAIL. **Step 3:** Implement. **Step 4:** PASS. **Step 5: Commit** `feat(api): log court changes`.

### Task 11: Venue closures

**Files:** Modify `apps/api/src/venue-closures/venue-closures.service.ts`, `venue-closures.repository.ts`, `venue-closures.module.ts`; extend `venue-closures.http.spec.ts`.

**Interfaces:** Actions `CLOSURE_CREATED`, `CLOSURE_UPDATED`, `CLOSURE_DELETED`; the note is truncated; `after` holds scope, reason, local date, times, court names. A closure rejected with `CLOSURE_BOOKING_CONFLICT` writes nothing.

- [ ] **Step 1:** Write failing tests. **Step 2:** `npm run test -w api -- venue-closures` → FAIL. **Step 3:** Implement. **Step 4:** PASS. **Step 5: Commit** `feat(api): log venue closure changes`.

### Task 12: Open play (staff actions)

**Files:** Modify `apps/api/src/open-play/open-play.service.ts`, `open-play.repository.ts` (`enable`, `setVisibility` transactions), `open-play.module.ts`; extend the open-play specs.

**Interfaces:** Actions `OPEN_PLAY_ENABLED`, `OPEN_PLAY_VISIBILITY_CHANGED`. When the caller is the booker (not venue staff), nothing is logged. Booker-only `cancel`, `join` and `leave` are not logged.

- [ ] **Step 1:** Write failing tests (staff logs, booker does not). **Step 2:** `npm run test -w api -- open-play` → FAIL. **Step 3:** Implement. **Step 4:** PASS. **Step 5: Commit** `feat(api): log staff open play changes`.

### Task 13: Hold expiry sweep

**Files:** Modify `apps/api/src/reservations/reservation-transitions.repository.ts` (`expireOverdue`, currently one `updateMany` at about line 189), `reservation-payments.service.ts` (`expire`), `reservations.module.ts`; extend `reservation-payments.http.spec.ts`.

**Interfaces:** Replace the `updateMany` with batches of at most 200: in one transaction select overdue `AWAITING_PAYMENT` ids with `FOR UPDATE SKIP LOCKED`, update them, and record one `RESERVATION_HOLD_EXPIRED` per row actually changed with `ActivityLogService.systemActor()`. Returns the count as today so the `{ expired: number }` response is unchanged. Availability's lazy hold release is untouched.

- [ ] **Step 1:** Write failing tests: three overdue holds yield three entries with actor SYSTEM; a row moved to `PAYMENT_SUBMITTED` by a competing mark-paid is not expired and not logged; running the sweep twice logs nothing the second time. **Step 2:** `npm run test -w api -- reservation-payments` → FAIL. **Step 3:** Implement. **Step 4:** PASS. **Step 5: Commit** `feat(api): log hold expiry sweeps`.

---

# Phase 3: Archive

### Task 14: Archive table and mover

**Files:**
- Modify: `apps/api/prisma/schema.prisma` (add `ActivityLogArchive`: same columns as `ActivityLog`, `id` uuid primary key, `seq BigInt @unique` **without** a default, same indexes)
- Create: `apps/api/src/activity-log/activity-log-archive.service.ts`, `activity-log-archive.repository.ts`, `activity-log-archive.service.spec.ts`, `activity-log-archive.integration.spec.ts`

**Interfaces:**
- Produces: `ActivityLogArchiveService.archiveOlderThan(cutoff: Date, batchSize?: number): Promise<{ moved: number; batches: number }>` (default batch 500; cutoff computed by the caller as now minus 12 calendar months in UTC, constant `ARCHIVE_AFTER_MONTHS = 12`). Each batch is one transaction: select ids with `createdAt < cutoff` ordered by `seq` `FOR UPDATE SKIP LOCKED`, insert exact copies into the archive preserving `id`, `seq`, and `createdAt`, delete those ids from `ActivityLog`, compare the inserted and deleted counts, and roll back on mismatch. After the run, write one `ACTIVITY_LOG_ARCHIVED` entry with `tenantId: null`, actor SYSTEM, metadata `{ moved, batches, cutoff }`.
- Produces: no update or delete route or method for either table beyond this mover.

- [ ] **Step 1: Write failing tests:** rows older than the cutoff move with identical field values and `seq`; newer rows stay; a second run moves nothing; a forced failure after the insert but before the delete leaves both tables unchanged; the archive table has no repository method other than `insertMany` and `list`.
- [ ] **Step 2:** Run `npm run test -w api -- activity-log-archive` → FAIL.
- [ ] **Step 3:** Implement. Use the migration-writer agent for the migration command and print it for the owner.
- [ ] **Step 4:** Run the same command → PASS.
- [ ] **Step 5: Commit** `feat(api): add activity log archive and mover`.

### Task 15: Archive cron route

**Files:** Create `apps/api/src/activity-log/activity-log-archive.controller.ts`; modify `activity-log.module.ts`, `vercel.json`; test `activity-log-archive.http.spec.ts`.

**Interfaces:** `GET /v1/internal/activity-log/archive` with `@AllowAnonymous()` and the same timing-safe `CRON_SECRET` bearer check as `ReservationExpiryController`; returns `{ moved: number; batches: number }`. Add a monthly cron entry in `vercel.json` next to the existing daily one, using the same `/api/backend` routing prefix. Extract the secret check into one shared helper only if it can be done without changing the existing controller's behaviour; otherwise duplicate the ten lines.

- [ ] **Step 1:** Write failing tests: no header gives 401; wrong secret 401; correct secret runs the mover once. **Step 2:** `npm run test -w api -- activity-log-archive.http` → FAIL. **Step 3:** Implement. **Step 4:** PASS. **Step 5: Commit** `feat(api): add monthly activity log archive cron route`.

### Task 16: Include archived in list, export and page

**Files:** Modify `activity-log.repository.ts`, `activity-log.service.ts`, `activity-log.controller.ts`, `activity-log-csv.ts` callers, `apps/web/components/venue-admin/activity/activity-filters.tsx`, `activity-page.tsx`, `apps/web/lib/validations/activity-log.ts`; extend `activity-log.http.spec.ts` and the validation test.

**Interfaces:** When `includeArchived=true`, `list` and `export` read hot rows by `seq desc` and, if the page is not full, continue from `ActivityLogArchive` with `seq` below the last hot row (archive holds only older rows, so no merge is needed); the scope predicate is applied to both. The cursor is unchanged (`seq`). The page gets an "Include archived" `Switch` that defaults off and resets pagination when toggled.

- [ ] **Step 1:** Write failing tests: with archived rows present, `includeArchived=false` hides them, `true` returns them after hot rows in strict `seq desc` across the boundary page; a venue-scoped user never sees another venue's archived rows (Review Focus 2); export honours the flag and the cap across both tables.
- [ ] **Step 2:** `npm run test -w api -- activity-log` → FAIL. **Step 3:** Implement (API then web). **Step 4:** Run `npm run test -w api -- activity-log`, `npm run test -w web`, `npm run typecheck -w web` → PASS. **Step 5: Commit** `feat: include archived entries in activity log list and export`.

---

## Self-review notes

- Spec coverage: schema (1), catalog and privacy (2), snapshots and transactional record (3), visibility and filters (4), export (5), Tier 1 and 2 (6, 7), page (8), Tier 3 and open play and system events (9–13), archive, cron, include-archived (14–16). `ACTIVITY_LOG_EXPORTED` is in 5, `ACTIVITY_LOG_ARCHIVED` in 14. Dropped by owner: trigger, hash chain, advisory lock.
- Cursor is `seq`, not `(createdAt, seq)` as the spec first said; `seq` is monotonic and unique across both tables, so one key suffices.
- Open assumptions for the executor to confirm in code, not decide silently: how the web resolves `tenantId` for the venue-admin shell; the exact repository file names for courts and venue settings; whether `reservation-csv.ts` needs `localTime` exported.
