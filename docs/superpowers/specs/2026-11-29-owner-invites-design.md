# Owner Invites Design

## Goal

Only people who have paid us can become venue owners. Billing is not integrated yet, so payment happens offline and a platform admin mints a one-time invite. Redeeming it creates the owner's business and first venue; the venue goes public by itself once it is ready to take bookings. No admin screen is built now: minting is an API call.

## Why

Today a business, venue and owner can only be created by hand (database, seed, `make-admin`). A self-serve owner sign-up would let anyone list courts. The invite is the gate; when billing arrives, a payment webhook calls the same mint step.

## Decisions (made with the owner)

- Gate: one-time invite, minted after offline payment. Anyone can have a player account; only a redeemed invite creates a business.
- The owner chooses the business name, venue name and booking URL slug when redeeming (not the admin).
- The business is `ACTIVE` on redeem (it is paid). The venue starts `PENDING` (manageable, hidden from the public).
- Activation is automatic: the venue flips `PENDING` to `ACTIVE` when ready. There is no "Go live" button.
- Minting is API-only (platform admins). No admin page, no CLI.

## Non-goals

- Billing, subscriptions, "paid through" dates, or an admin UI. Staff invites (the Team page already adds existing users). Owners creating extra venues. Email delivery of the invite (the admin sends the link). Changing the player experience.

## Data

New table `OwnerInvite` (migration, owner approval required before it runs):

- `id`, `tokenHash` (unique; SHA-256 hex of the raw token, never the token), `email` (nullable, lowercased), `note` (nullable, free text such as a payment reference), `createdById` (user), `expiresAt`, `revokedAt`, `redeemedAt`, `redeemedById`, `tenantId` (unique, nullable; the business it created), `createdAt`. Index on `expiresAt`.
- Derived status: `REDEEMED` if `redeemedAt`, else `REVOKED` if `revokedAt`, else `EXPIRED` if `expiresAt` is past, else `UNUSED`.

## Token

32 random bytes (`crypto.randomBytes(32)`), base64url. Shown once, in the mint response. Looked up by hash. Treated like a gift code: possession plus (when set) a matching account email.

## API

Platform admin only (`assertPlatformAdmin`):

- `POST /v1/admin/owner-invites` `{ email?, note?, expiresInDays? }` (default 14, 1 to 60). Returns 201 `{ id, token, path, expiresAt }` where `path` is `/onboard?invite=<token>`; the admin prefixes the site origin. The token is never returned again.
- `GET /v1/admin/owner-invites`: list without tokens: `{ id, email, note, status, createdAt, expiresAt, redeemedAt, createdBy: { name, email }, tenant: { id, name } | null }`, newest first.
- `DELETE /v1/admin/owner-invites/:id`: revoke an `UNUSED` invite (204); 409 if redeemed or already revoked; 404 if unknown.

Any signed-in user, rate-limited:

- `POST /v1/owner-invites/preview` `{ token }` returns `{ emailLocked: boolean }` for a usable invite, or 404/410 with a code: `INVITE_INVALID`, `INVITE_EXPIRED`, `INVITE_REVOKED`, `INVITE_USED`. Anonymous callers can preview (so the page can explain before sign-in); redeem needs a session.
- `POST /v1/owner-invites/redeem` `{ token, businessName, venueName, slug, city?, timezone?, phone? }`, session required. In one transaction:
  1. Compare-and-set the invite: set `redeemedAt`, `redeemedById` where `tokenHash` matches, not redeemed, not revoked, not expired, and (`email` null or equal to the caller's lowercased email). Zero rows updated means the specific error code above (or `INVITE_EMAIL_MISMATCH` 403).
  2. Create `Tenant` (`ACTIVE`, name = `businessName`, `tenantOwnerName` = user name, `email` = user email), a tenant-wide `OWNER` `TenantMember` for the caller, and a `Venue` (`PENDING`, `name`, `slug`, `city`, `timezone` default `Asia/Manila`, country `PH`, `phone`).
  3. Link `tenantId` on the invite.
  A slug that fails `isValidSlug` returns 400; a taken slug returns 409 `SLUG_TAKEN`; either rolls the transaction back, so the invite is not consumed. Response 201 `{ tenantId, venue: { id, slug, name } }`.

A user may redeem an invite while already owning another business (a second business).

## Automatic activation

`VenueActivationService.activateIfReady(venueId)`: a compare-and-set that updates the venue `PENDING` to `ACTIVE` only when: the venue is `PENDING`, its tenant is `ACTIVE`, `hourlyRate` and `paymentQrKey` are set, and at least one court is `ACTIVE`. One-way only; it never changes `SUSPENDED`, `INACTIVE` or `ACTIVE`.

Called after (and never failing) the save in: court create, court update, payment-settings put, payment QR put. Failures are logged and swallowed.

`ManagedVenue` gains `status: VenueStatus` (additive) so the web app can show setup progress and a one-time "you're live" message.

## Web (owner's UI work)

- `/onboard?invite=<token>`: signed-out visitors are sent to sign in or sign up and returned (the safe return path allows exactly `/onboard` with one `invite` parameter of base64url characters). Shows a clear message for an invalid, expired, revoked or used invite. A form asks for business name, venue name, booking URL slug (with format hints; the API is the authority), city, phone and timezone; on success go to `/venue-admin`.
- Overview shows a setup checklist while the selected venue is `PENDING` (courts, rates, payment QR; each links to its page) and a one-time "You're live" message when it flips.
- Storefront: "List your venue" becomes "Request access"; the sign-up page drops the "List a venue" choice. The request-access contact is an owner-supplied email (`NEXT_PUBLIC_REQUEST_ACCESS_EMAIL`); if unset the CTA is hidden.

## Security notes

- The token is shown once and only its hash is stored. Single use is the compare-and-set. Redeem and preview are rate-limited (tight, per IP). All admin endpoints are platform-admin only.
- An email-bound invite currently matches the signed-in account's email address but does not require that address to be verified. Treat the link as a private gift code and send it privately; revisit this rule before relying on email binding as proof of ownership.
- Audit: creating, revoking and redeeming an invite are logged with actor ids; the table itself is the record.

## Acceptance

- A non-admin cannot mint, list or revoke invites (403).
- An invite works exactly once even under concurrent redeems; it fails after expiry or revoke; a slug conflict does not consume it.
- Redeem creates an `ACTIVE` business, the caller as tenant-wide `OWNER`, and a `PENDING` venue; the caller then reaches `/venue-admin`.
- The venue appears publicly only after rate, QR and an active court exist, with no manual step; an unrelated `SUSPENDED` venue is never reactivated.
- No tokens are stored in plain text or returned by list.

## How a platform admin mints (no UI)

While signed in as a platform admin, run in the browser console on the site:
`fetch('/api/backend/v1/admin/owner-invites',{method:'POST',credentials:'include',headers:{'content-type':'application/json'},body:JSON.stringify({email:'owner@example.com',note:'paid GCash ref 1234'})}).then(r=>r.json()).then(console.log)`
then send `<site origin><path>` privately. Documented in `docs/OWNER-INVITES.md`.
