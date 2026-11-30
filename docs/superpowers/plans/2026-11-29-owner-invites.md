# Owner Invites Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Let a platform admin mint one-time owner invites; redeeming one creates the owner's business and first venue; venues go public automatically when ready.

**Architecture:** New `OwnerInvite` table with hashed tokens; pure rules in one file; admin and public controllers in a new `owner-invites` module; a transactional redeem; a small `VenueActivationService` called from existing court and payment-settings services. Web gets an onboarding page, a setup checklist and wording changes.

**Tech Stack:** NestJS, Prisma, `@workspace/shared`, Next.js, `node:test`, Jest/Supertest.

**Spec:** `docs/superpowers/specs/2026-11-29-owner-invites-design.md`

**Split:** Codex owns Tasks 1 to 6 (API, schema, docs). Claude owns Tasks 7 to 9 (all `apps/web`). One branch, explicit-path commits, no pushes. Depends on PR #52 being merged (the workspace pages and `ManagedVenue`).

## Global Constraints

- Tokens: 32 random bytes, base64url; only the SHA-256 hash is stored; the raw token is returned once by the mint call and never logged.
- Single use is a compare-and-set update inside the redeem transaction; a failed redeem (slug conflict, invalid slug) must leave the invite unconsumed.
- Platform-admin endpoints call `AuthorizationService.assertPlatformAdmin`. Redeem requires a session. Preview and redeem are throttled tightly (follow the existing `@Throttle` pattern; e.g. 10 per minute per IP).
- Reuse `isValidSlug`/`getSlugValidationError` and `isValidTimeZone`. Slug uniqueness is enforced by the existing unique index; map `P2002` to 409 `SLUG_TAKEN`.
- Activation is one-way `PENDING` to `ACTIVE`, requires tenant `ACTIVE`, `hourlyRate`, `paymentQrKey` and at least one `ACTIVE` court, and never fails the save that triggered it.
- No new dependencies. The schema change needs the owner to run the migration: edit `schema.prisma`, then stop and report the exact `prisma migrate dev` command. Do not run migrations.
- API specs need `TEST_DATABASE_URL`; run with `R2_ENABLED=false`; stop and report if the DB is unavailable.
- Commit explicit paths only, no attribution lines, never push.

## Review Focus

- Two concurrent redeems of one token: exactly one wins.
- Slug conflict and invalid slug roll back and leave the invite `UNUSED`.
- Expired, revoked, used and unknown tokens each return the right code; email-bound invite rejects another account.
- List and preview never expose the token or its hash.
- Activation never touches `SUSPENDED`, `INACTIVE`, an already `ACTIVE` venue, or a venue under a non-`ACTIVE` tenant.
- A failing activation does not fail the court or payment-settings save.
- A redeem by an existing owner of another business creates a second, separate business.

## Task 0: Start clean

- [ ] `git switch main && git pull --ff-only` (PR #52 merged); `git status --short` shows no tracked changes. `git switch -c feat/owner-invites`; commit the spec and this plan first as `docs: add owner invites design and plan`.

## Task 1: Schema and shared contracts (Codex)

- [ ] Add `OwnerInvite` to `apps/api/prisma/schema.prisma` per the spec (relations to `User` for creator and redeemer, optional to `Tenant`; `tokenHash` unique; `tenantId` unique nullable; index on `expiresAt`).
- [ ] Add shared types in `packages/shared/api/owner-invites.d.ts` and export them: `OwnerInviteStatus`, `CreateOwnerInviteRequest`, `CreateOwnerInviteResponse`, `OwnerInviteSummary`, `ListOwnerInvitesResponse`, `PreviewOwnerInviteRequest`/`Response`, `RedeemOwnerInviteRequest`/`Response`, error code union `OwnerInviteErrorCode`. Add `status: VenueStatus` to `ManagedVenue`.
- [ ] **Stop and report** the migration command for the owner to run from `apps/api` (`npx prisma migrate dev --name add_owner_invites`) and wait for the go-ahead before any step that needs the new table.
- [ ] Commit schema and shared types as `feat(api): add owner invite schema and contracts`.

## Task 2: Invite rules (pure)

**Files:** `apps/api/src/owner-invites/owner-invite.rules.ts`, `.spec.ts`.

**Interfaces (produces):** `generateInviteToken(): { token: string; tokenHash: string }`; `hashInviteToken(token: string): string`; `inviteStatus(invite: { redeemedAt: Date | null; revokedAt: Date | null; expiresAt: Date }, now: Date): OwnerInviteStatus`; `emailAllowed(inviteEmail: string | null, userEmail: string): boolean` (case-insensitive); `normalizeRedeemInput(input): { ok: true; value } | { ok: false; error: string }` (trims names, requires business and venue name 2 to 80 chars, validates slug via `isValidSlug`, timezone via `isValidTimeZone`).

- [ ] Specs first: token length and uniqueness; hash is stable and not the token; each status branch incl. expiry boundary; email-bound rules; input validation cases (empty names, bad slug, reserved slug, bad timezone, defaults applied).
- [ ] Implement; commit as `feat(api): add owner invite rules`.

## Task 3: Admin endpoints

**Files:** `owner-invites.module.ts`, `owner-invites.repository.ts`, `owner-invites-admin.controller.ts`, `owner-invites.service.ts`, DTOs, `owner-invites-admin.http.spec.ts`; register in `app.module.ts`.

- [ ] HTTP specs: non-admin 403 on all three; mint returns a token once and stores only a hash; list shows statuses and no token or hash; revoke works once, 409 on redeemed or already revoked, 404 unknown; `expiresInDays` bounds (1 to 60) and email lowercased.
- [ ] Implement per the spec (Prisma in the repository, business rules in the service, explicit return types). Log mint and revoke with the actor id.
- [ ] Run the specs; commit as `feat(api): add owner invite admin endpoints`.

## Task 4: Preview and redeem

**Files:** `owner-invites-public.controller.ts`, service and repository additions, `owner-invites-redeem.http.spec.ts`.

- [ ] Specs: preview codes for unknown, expired, revoked, used; `emailLocked` flag; redeem happy path creates `ACTIVE` tenant, tenant-wide `OWNER` member, `PENDING` venue and links the invite; redeem needs a session (401); email-bound mismatch 403 `INVITE_EMAIL_MISMATCH`; reuse of a used token fails; **concurrency**: two simultaneous redeems of one token yield one 201 and one failure; **rollback**: taken slug returns 409 and the invite stays `UNUSED`, then succeeds with a free slug; invalid slug 400 leaves it `UNUSED`; existing owner redeeming a second invite gets a separate business; `managed-venues` then includes the new venue.
- [ ] Implement the transaction with a compare-and-set `updateMany` on the invite and `P2002` to `SLUG_TAKEN`; apply throttling.
- [ ] Run the specs; commit as `feat(api): add owner invite preview and redeem`.

## Task 5: Automatic venue activation

**Files:** `apps/api/src/venues/venue-activation.service.ts`, `.spec.ts`/`.http.spec.ts`; edits to courts and payment-settings services, modules.

- [ ] Specs: a `PENDING` venue under an `ACTIVE` tenant flips when the last of rate, QR and an active court is saved (test each order); does not flip with any one missing; never changes `SUSPENDED`, `INACTIVE`, `ACTIVE`, or a venue whose tenant is not `ACTIVE`; a thrown activation error does not fail the triggering save; `ManagedVenue.status` reflects the change.
- [ ] Implement `activateIfReady(venueId)` as a guarded conditional update; call it after court create, court update, payment-settings put and payment QR put; add `status` to the managed-venues mapping.
- [ ] Run these specs plus `courts.http`, `venue-payment-settings.http` and `me.http`; commit as `feat(api): activate ready venues automatically`.

## Task 6: Docs and final API check

- [ ] Write `docs/OWNER-INVITES.md`: how a platform admin mints, lists and revokes (the console `fetch` snippet from the spec, `curl` with a session cookie), expiry and revoke behavior, the security note on email binding, and how to make a user a platform admin (`dev:make-admin`).
- [ ] Run `npm run test -w api -- owner-invites venue-activation courts.http venue-payment-settings me.http reservation-payments`, `npm run lint -w api` (0 errors), `npm run build -w api`. Commit as `docs: document owner invites`.

## Tasks 7 to 9 (Claude, `apps/web`)

- [ ] **7. Onboarding page.** `/onboard?invite=`: preview check with explicit invalid, expired, revoked and used states; sign-in/sign-up round trip (extend `safeReturnTo` to allow exactly `/onboard` with one `invite` base64url parameter, with tests); the redeem form with inline slug hints and API error mapping (`SLUG_TAKEN`, validation); redirect to `/venue-admin` on success.
- [ ] **8. Setup checklist.** Overview shows courts, rates and payment QR progress with links while the selected venue is `PENDING`; a one-time "You're live" message when `status` flips; selected-venue and nav stay usable while `PENDING`.
- [ ] **9. Wording.** "List your venue" becomes "Request access" (env-controlled contact, hidden when unset); remove the "List a venue" choice from sign-up.

## Review Acceptance Checklist

- [ ] Only platform admins can mint, list or revoke; tokens are never stored or listed.
- [ ] An invite works once, under concurrency, and survives a failed slug.
- [ ] Redeem yields an `ACTIVE` business, tenant-wide `OWNER`, and a `PENDING` venue the owner can manage.
- [ ] A venue goes public automatically only when rate, QR and an active court exist, and never from `SUSPENDED` or `INACTIVE`.
- [ ] Docs explain minting without a UI.
