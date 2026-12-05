# Activity log (audit trail) with archive and CSV export: design

Status: APPROVED by the owner on 2026-12-05 (v3, simplified; see Owner decisions at the end). Previously DRAFT v2. Approach B and CSV export chosen by the owner on 2026-12-05. Builder review (Codex) done, see docs/superpowers/plans/2026-12-05-activity-log-review-codex.md; resolutions below. Awaiting owner answers on the two open items, then approval. No code written yet.

## Intent and why

Owners need to know which staff member did what, so there is accountability when a dispute comes up (for example a payment confirmed that never arrived, or "I never made that booking"). Every meaningful action by an owner or staff member must be recorded with who, what, when and the before/after values, shown on a new Activity Log page, and kept forever.

## Goals

- Record every mutating admin action listed in the catalog below, written in the same DB transaction as the change itself.
- Log is append-only: no edit or delete through the app, and the database refuses edits and deletes.
- A new protected page lists entries with filters and an include-archived toggle.
- CSV export of the filtered view.
- Old entries move to an archive table, still queryable, still append-only.
- Tamper evidence: each entry is hash-chained to the previous one in its tenant.

## Non-goals

- Player-side actions (booking, uploading proof, joining open play). They already live in reservation state.
- Failed or throttled requests, and denied-permission attempts.
- Shipping logs to an external service.
- Any retention-based deletion. Entries are never deleted.
- A UI to verify the hash chain (a service method and a test only in v1).
- Alerts or notifications on suspicious activity.

## Anti-goals

- A rolled-back change must never leave a log entry, and a committed change must never lack one. So: no fire-and-forget logging, no after-commit logging.
- No blanket interceptor guessing at meaning. Each service states its action explicitly.
- Logs must not become a second copy of sensitive data (see Privacy).

## Approaches considered

1. **One table plus a later archiver that exports to object storage.** Simplest, but the "no delete" guarantee has a deliberate hole and archived months drop out of the page. Rejected.
2. **Hot table plus an archive table in the same database** (chosen): a monthly job moves old rows across in one transaction. Everything stays searchable and nothing leaves the database.
3. **External logging service.** Loses same-transaction atomicity, adds a vendor, and makes the page depend on a third party. Rejected.

## Design

### Schema (migration-writer; owner runs the migration; one hand-written trigger migration is the single raw-SQL exception, clearly labelled)

`ActivityLog` and `ActivityLogArchive`, identical columns:

- `id` uuid pk, `seq` bigint autoincrement (display and tie-break order).
- `tenantId` string, `venueId` string? (null for tenant-level events). Plain ids, **no foreign keys and no cascade**, so the log survives deletion of the venue, user or tenant.
- `actorId` string? (null = system), `actorName`, `actorEmail`, `actorRole` (`OWNER | STAFF | PLATFORM_ADMIN | SYSTEM`): snapshots taken at write time.
- `action` string (a TypeScript const union, not a Postgres enum, so adding actions needs no migration), `entityType`, `entityId`?, `entityLabel`? (snapshot such as a reservation reference or court name), `summary` (one human line).
- `before` Json?, `after` Json? (changed fields only, from a per-entity allowlist), `metadata` Json?.
- `createdAt` timestamptz, `prevHash` string?, `hash` string.
- Indexes: `(tenantId, createdAt desc)`, `(tenantId, venueId, createdAt desc)`, `(tenantId, actorId, createdAt desc)`, `(tenantId, action, createdAt desc)`, `(entityType, entityId)`.

### Append-only enforcement

- Trigger on both tables rejects `UPDATE` and `TRUNCATE` always.
- `ActivityLogArchive` also rejects `DELETE`.
- `ActivityLog` allows `DELETE` only while a transaction-local setting (`SET LOCAL rallyhub.archiving = 'on'`) is set, which only the archive mover sets, and only for rows it has just inserted into the archive in the same transaction.
- The app exposes no update or delete route, repository method or DTO for either table.

### Hash chain

- `hash = sha256(prevHash + canonical JSON of the entry's fields)`. `prevHash` is the tenant's latest entry hash across hot and archive.
- Writes take `pg_advisory_xact_lock(hashtext(tenantId))` so the chain is serial per tenant.
- The mover copies `hash` and `prevHash` unchanged, so the chain verifies across both tables.
- `ActivityLogService.verifyChain(tenantId)` walks both tables in `seq` order. Covered by a test that mutates a row (as superuser) and expects detection.

### Writing entries

- `ActivityLogService.record(tx, entry)` requires the Prisma transaction client, so callers cannot log outside their transaction. Services that do not use a transaction today get one for the mutation plus the log insert.
- Actor is resolved from the session user: name and email from the user row, role from the membership (or `PLATFORM_ADMIN`, or `SYSTEM` for jobs).
- Prisma calls stay in a repository; the service builds the entry and hash.

### Action catalog

Tier 1, money and bookings (the accountability core):
- `RESERVATION_MANUAL_CREATED` (manual booking; after: courts, times, total, guest name, masked phone)
- `PAYMENT_CONFIRMED`, `PAYMENT_REJECTED` (with reason)
- `PAYMENT_SETTINGS_UPDATED`, `PAYMENT_QR_UPDATED` (never store the QR key or account numbers, only "changed" plus non-secret fields)
- `RECEIPT_VIEWED` (read, logged), `RESERVATIONS_EXPORTED` (read, logged with filters and row count)

Tier 2, access and people:
- `TEAM_MEMBER_ADDED`, `TEAM_MEMBER_REMOVED`, `TEAM_MEMBER_ROLE_CHANGED` (both the venue-team and tenant-member controllers)
- `OWNER_INVITE_CREATED`, `OWNER_INVITE_REVOKED`
- `TENANT_STATUS_CHANGED`, `TENANT_UPDATED`, `TENANT_DELETED`

Tier 3, venue configuration:
- `VENUE_CREATED`, `VENUE_UPDATED`, `VENUE_DELETED`, `VENUE_IMAGE_UPDATED`, `VENUE_IMAGE_REMOVED`
- `BOOKING_SETTINGS_UPDATED`, `BOOKING_SETTINGS_RESET`
- `COURT_CREATED`, `COURT_UPDATED`, `COURT_DELETED`
- `CLOSURE_CREATED`, `CLOSURE_UPDATED`, `CLOSURE_DELETED`

Tier 4, open play (staff-initiated only):
- `OPEN_PLAY_ENABLED`, `OPEN_PLAY_VISIBILITY_CHANGED`, `OPEN_PLAY_CANCELLED` (cancelled by staff rather than by the booker)

Tier 5, system:
- `RESERVATION_HOLD_EXPIRED` (actor `SYSTEM`), if a hold expiry write path exists. Builder to confirm; expiry may be lazy today.

Meta:
- `ACTIVITY_LOG_EXPORTED` (exporting the log is itself logged)

### Privacy (entries live forever and cannot be deleted)

- Never log secrets, storage keys, tokens, QR images or full account numbers.
- Guest phone is stored masked (last 4 digits). Guest name is stored; it is needed to identify a booking.
- `before`/`after` use per-entity field allowlists, not whole rows.

### Visibility

- Owners and tenant-wide staff: all entries for the tenant (all venues plus tenant-level events).
- Venue-scoped staff: only entries for their venue(s). Tenant-level entries are not shown to them. (Owner said "everyone can see it for now"; this is my call, so a venue-scoped person cannot read another venue's activity. Easy to widen.)
- Platform admins: all tenants they can read.
- Everyone with access is read-only.

### API

- `GET` list: filters `venueId`, `actorId`, `action` (or category), `entityType`, `from`, `to`, `includeArchived`; cursor pagination by `(createdAt, seq)`; reads hot only unless `includeArchived`.
- `GET` export: same filters, returns CSV. Row cap like the reservation export (limit setting injectable for tests), `truncated` signalled the same way, formula-injection-safe cells and preserved phone strings by reusing the existing CSV helpers. Writes `ACTIVITY_LOG_EXPORTED`. Timestamps rendered in the venue timezone where a venue exists, UTC otherwise.
- Route naming, controller placement and tenant resolution follow the existing conventions (builder to pick, reservations admin controller as the model).
- Types in `packages/shared`, type-only.

### Archive job

- Moves entries older than N months (default 12, configurable constant) in batches, each batch in one transaction: insert into archive, set `rallyhub.archiving`, delete from hot, assert counts match.
- There is no scheduler in the repo today. Trigger: a secret-protected endpoint called by Vercel Cron monthly (builder to confirm against the Vercel setup in the project notes). The job is idempotent and safe to run repeatedly.
- The job logs one `SYSTEM` entry per run (`ACTIVITY_LOG_ARCHIVED`, count and cutoff).

### Web

- New protected page `app/(protected)/venue-admin/activity`, sidebar item, intro pattern per repo convention.
- TanStack Query hook, Axios wrapper in `lib/api`, Zod filters in `lib/validations`.
- Table (shadcn primitives): time, actor (name plus role badge), action label, subject, venue, summary. Row expands to a before/after diff. Filters: date range, person, action category, venue, include-archived toggle. Export CSV button honours the filters. Handle `isPending`, empty and error states. Light and dark via theme tokens.

### Testing

- Unit: entry builder, hash, per-entity allowlists, masking.
- DB-backed: trigger rejects update, delete, truncate on both tables; mover succeeds and nothing else can delete; chain verifies across hot and archive; tampering is detected.
- HTTP: visibility scoping (owner, tenant-wide staff, venue staff, other-tenant, platform admin), filters, cursor, export cap and truncation, export is logged.
- Table-driven coverage test: every action in the catalog is recorded by its call site, in the same transaction, and a failing mutation leaves no entry.

## Parts left to the builder

- Exact route names and where tenant is resolved from for a venue-admin page.
- Mutation call sites that are not transactional today.
- Whether hold expiry is a real write path to log.
- Vercel cron wiring details.

## Questions for the reviewer

1. Is advisory-lock chaining per tenant acceptable on the booking-heavy write path, or should manual-booking latency drive a different design?
2. Tenant deletion today: does it cascade or block? The log must survive it.
3. Is the session-setting exception on the `DELETE` trigger sound, and is there a simpler safe way for the mover?
4. Anything in the catalog that has no good transaction boundary, or any mutating route missing from it?

## Review resolutions (added after builder review)

Calls made by me (marked so the owner can overrule):

- **Global events.** `tenantId` becomes nullable. A null tenant means a platform-level event (invite created/revoked, tenant created, archive-run summary). Those are visible to platform admins only. Entries are never rewritten once written. My call.
- **Missing actions added:** `TENANT_CREATED`, `OWNER_INVITE_REDEEMED` (one onboarding event with the created tenant, venue and courts in `after`, rather than child events), `TEAM_MEMBER_SCOPE_CHANGED`, `TEAM_MEMBER_REACTIVATED`, `VENUE_ACTIVATED` (emitted in the same transaction as the court or payment change that triggers it), `ACTIVITY_LOG_ARCHIVED`. My call.
- **`OPEN_PLAY_CANCELLED` dropped.** Cancel is booker-only in code, so there is no staff path to log. The payment rejection event already covers staff-driven cancellation. Keep `OPEN_PLAY_ENABLED` and `OPEN_PLAY_VISIBILITY_CHANGED`. My call.
- **`TENANT_DELETED`** means the existing soft delete (status to INACTIVE), with before and after status.
- **Reads are logged as issuance, not delivery.** `RECEIPT_VIEWED` means a signed URL was issued to an authorised staff member; `RESERVATIONS_EXPORTED` and `ACTIVITY_LOG_EXPORTED` mean the CSV was generated. The log insert happens before the URL or CSV is returned; if the insert fails, nothing is returned. Upload-URL routes are excluded (no persisted mutation).
- **Hold expiry** is a real bulk write today. Log one `RESERVATION_HOLD_EXPIRED` per row actually changed, using `UPDATE ... RETURNING` in bounded batches so a row won by a racing payment is never logged as expired.
- **Archive cron** reuses the existing Vercel cron route and `CRON_SECRET` bearer pattern in `reservation-admin.controller.ts`, not a new mechanism.
- **Typed repository SQL is allowed** for advisory locks and the archive mover. The "single raw-SQL exception" now covers trigger, function and role DDL only, written in one clearly labelled migration.
- **Transaction ownership.** Repositories expose a unit-of-work callback that supplies the audit context; services cannot call `record` with a bare root client. Existing hidden transactions (manual create, payment transitions, QR replace, settings replace, invite redeem, open-play enable) are changed to accept the audit callback. Court activation moves into the initiating transaction.
- **Locks.** One documented lock order: user, then sorted courts, then reservation rows, then the tenant audit lock last, so audit never waits while another writer waits on courts. The advisory key is namespaced (`activity-log:<tenantId>`), not bare `hashtext`.
- **Sequence and hash.** One authoritative `seq` allocated after taking the chain lock, from a single sequence, preserved on archive. The design must spell out the canonical form (signed field list, key order, UTC timestamps, bigint as string). Rollback gaps are not tampering.
- **Privacy.** `summary`, `entityLabel` and `metadata` use per-action schemas, not free text, and free-text inputs (reasons, notes) are stored truncated. No tokens, keys or signed URLs ever enter the hash payload.
- **Visibility.** Server-side allowed-venue predicate applied to rows, filter options, cursor and export. A moved member's event is recorded against the old venue, with the new venue in `after`. Venue name and timezone are snapshotted in `metadata` so exports survive venue deletion.
- **Chain limits stated honestly.** The chain detects edits to the middle of the log. It cannot detect removal of the latest entries by someone with full database control unless the head hash is anchored somewhere outside the database.

### Open items for the owner

1. **How strong is the "cannot delete" guarantee?** See the message to the owner. Default if no answer: guard against app bugs and staff (trigger plus hash chain), not against a person with full database admin access.
2. **Delivery in phases or all at once?** Default if no answer: phase 1 is the foundation plus Tier 1 and Tier 2 (money, bookings, team); phase 2 is the venue configuration events; phase 3 is archive, hash verification and the cron.

## Owner decisions (2026-12-05) - these supersede anything above that conflicts

- **Immutability is application-level only.** There is no update or delete endpoint, repository method or DTO for `ActivityLog` or `ActivityLogArchive`. **Dropped for now:** the Postgres append-only triggers, the `rallyhub.archiving` session flag, the hash chain (`prevHash`, `hash`, `verifyChain`), and the per-tenant advisory lock. Consequences: no raw-SQL migration is needed, `seq` is a plain bigint identity, and log writes add no cross-writer locking to the booking path. A trigger can be added later in one migration; a hash chain cannot cover entries written before it exists, so that tradeoff is accepted.
- **Archive mover** is a plain bounded transaction: insert into archive, delete the same ids from hot, check counts match, roll back on mismatch. Same cron route and `CRON_SECRET` pattern as above.
- **Delivery in phases:**
  1. Foundation (tables, `ActivityLogService.record` with unit-of-work audit context, actor snapshots, list API, page, CSV export) plus Tier 1 (money, bookings, receipts, exports) and Tier 2 (team, invites, tenant) events.
  2. Venue configuration events (venues, booking settings, images, courts, closures, venue activation, open play enable/visibility, hold expiry).
  3. Archive table, mover job, cron route, include-archived toggle.
- Everything else in "Review resolutions" stands, except the lock-order line (now only user, then sorted courts, then reservation rows; the audit insert is a plain insert at the end of the transaction).
