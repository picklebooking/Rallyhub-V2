# Owner invites

Owner invites are the manual access gate for creating a venue business. After
offline payment, a platform admin mints an invite and privately sends the
resulting onboarding link to the owner. Redeeming the invite creates an ACTIVE
tenant, a tenant-wide OWNER membership for the signed-in user, and a PENDING
venue.

## Make an account a platform admin

Sign in to the API's database with the intended admin account once, then run
from the repository root:

```bash
npm run dev:make-admin -w api -- admin@example.com
```

The command uses `DATABASE_URL` from `apps/api/.env`. It only writes to a local
database by default and refuses when `NODE_ENV=production`. To remove the role,
run:

```bash
npm run dev:make-admin -w api -- admin@example.com --revoke
```

## Mint, list, and revoke

Sign in on the site as a platform admin and choose **Platform admin** in the
account menu (`/platform`). **Create invite** shows the full link once, so copy
it before closing the dialog. The same page lists every invite and revokes
unused ones.

### Using the API instead

While signed in as a platform admin on the site, open the browser console and
mint an invite:

```js
fetch('/api/backend/v1/admin/owner-invites', {
  method: 'POST',
  credentials: 'include',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify({
    email: 'owner@example.com',
    note: 'offline payment reference 1234',
  }),
})
  .then((response) => response.json())
  .then(console.log)
```

The response contains `id`, `token`, `path`, and `expiresAt`. The path is
`/onboard?invite=<token>`; prepend the site origin and send that link privately.
The raw token is returned only once. The API stores only its SHA-256 hash.

For command-line use, set the API origin to the web proxy and pass your current
Better Auth session cookie. For a local web app, the origin is usually
`http://localhost:3000/api/backend`; for a deployment, use
`https://<site-origin>/api/backend`.
The cookie name is `better-auth.session_token` over HTTP and
`__Secure-better-auth.session_token` over HTTPS.

```bash
API_ORIGIN='http://localhost:3000/api/backend'
SESSION_COOKIE='<better-auth.session_token value>'

# Mint an invite (the token is shown once in this response).
curl -sS -X POST "$API_ORIGIN/v1/admin/owner-invites" \
  -H "Cookie: better-auth.session_token=$SESSION_COOKIE" \
  -H 'Content-Type: application/json' \
  --data '{"email":"owner@example.com","note":"offline payment reference 1234"}'

# List invites. Responses include status and creator/tenant details, never token data.
curl -sS "$API_ORIGIN/v1/admin/owner-invites" \
  -H "Cookie: better-auth.session_token=$SESSION_COOKIE"

# Revoke an unused invite by its id.
curl -i -X DELETE "$API_ORIGIN/v1/admin/owner-invites/<invite-id>" \
  -H "Cookie: better-auth.session_token=$SESSION_COOKIE"
```

In Postman, import `docs/api/postman/RallyHub API.postman_collection.json` and
the matching environment, run **Auth > Sign in (owner)** as a platform admin,
then use the **Owner invites** folder. **Mint invite** saves `inviteId`,
`inviteToken`, and `inviteLink` (the full onboarding URL) to the environment.
Postman password sign-in works only where the CAPTCHA is off (local setups
without `TURNSTILE_SECRET_KEY`); it does not work against production.

All three admin endpoints require the platform-admin role. A non-admin receives
403. The list reports `UNUSED`, `EXPIRED`, `REVOKED`, or `REDEEMED`; it does not
include the raw token or its hash.

## Expiry and revocation

Invites expire after 14 days by default. Mint requests may set `expiresInDays`
from 1 to 60. Expired invites cannot be previewed or redeemed. Only an unused,
unexpired invite can be revoked. A successful revoke takes effect immediately;
later preview or redeem requests receive `INVITE_REVOKED`. Revoking an already
revoked or redeemed invite returns 409. Unknown invite ids return 404.

If an invite expires, is revoked, or is redeemed by the wrong account, mint a
new invite when appropriate. The original token cannot be recovered from the
database or list endpoint.

## Email binding and link handling

An invite can be bound to an email address. Redemption compares that address
case-insensitively with the signed-in account's email and rejects a mismatch
with `INVITE_EMAIL_MISMATCH`. Redemption currently does not require the account
email to be verified. Treat an email-bound link as a private gift code, send it
only to the intended recipient, and do not treat email binding alone as proof
of identity.

Invite tokens are 32 random bytes encoded as base64url. They are single-use;
the redeem operation claims the invite inside the same transaction that
creates the business and venue. A slug conflict or invalid onboarding input
rolls back the transaction and leaves the invite unused.

## Venue setup after redemption

The new venue starts as PENDING and is manageable by its owner, but it is not
public. It becomes ACTIVE automatically after its tenant is ACTIVE and the
venue has an hourly rate, a payment QR, and at least one ACTIVE court. The
activation is one-way: it does not reactivate a SUSPENDED or INACTIVE venue.
