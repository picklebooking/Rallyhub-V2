# Platform admin page: owner invites

## Intent

Onboarding a venue owner currently means signing in through Postman and calling
the invite API by hand, which does not work against production because sign-in
there needs a CAPTCHA token. A platform admin should be able to do it from the
website: create an invite, copy the link, see what happened to it, revoke it.

## Goals

- A **Platform admin** item in the account menu, shown only to platform admins.
- A `/platform` page to create, list and revoke owner invites.
- Works for a platform admin who manages no venue.

## Non-goals

- Listing, suspending or editing businesses (later, needs new API work).
- The platform activity log.
- Granting or removing platform admin. That stays `dev:make-admin`.
- Emailing the invite. The admin copies the link and sends it.
- Changing how invites are redeemed, expire or are stored.
- Pagination of the invite list (the API returns every invite; fine at this scale).

## Approaches

**Where the page lives**
1. Its own `/platform` area with its own layout. **Picked.**
2. A page inside the venue workspace. Rejected: its layout redirects anyone
   without a venue to `/bookings`, and platform admin is not a venue role.

**How the web knows you are a platform admin**
1. New `GET /v1/me/platform-access`. **Picked**: small, explicit, next to
   `GET /v1/me/managed-venues`.
2. Add the flag to `GET /users/me`. Rejected: `users.http.spec.ts` asserts that
   response excludes internal admin flags.
3. Call the invite list and treat 403 as "no". Rejected: loads every invite on
   every page that shows the menu, and logs a 403 for every normal user.

## Design

### API

- `GET /v1/me/platform-access` returns `{ isPlatformAdmin: boolean }` for the
  session user. Signed out is 401. It reads `User.isPlatformAdmin` on each call
  through `AuthorizationService.isPlatformAdmin`, and takes no input.
- Shared type `PlatformAccessResponse` in `@workspace/shared`.
- `CreateOwnerInviteDto.note` gets `@MaxLength(500)`.
- The existing `admin/owner-invites` routes are unchanged. Each already calls
  `assertPlatformAdmin`; that stays the only access control that matters.

### Web: access

- `app/(platform)/layout.tsx` is a server layout: 401 redirects to `/sign-in`;
  not a platform admin renders the 404 page, so the area is not advertised; any
  other error reaches the error page. `noindex`, and `/platform` is added to the
  robots disallow list.
- The account menu (site header and venue topbar share it) shows **Platform
  admin** when the access query returns true. It sits after **Venue workspace**
  but does not depend on it: an admin with no memberships sees it. It shows
  nothing while loading or on error.

### Web: the page

Route `/platform`. It looks like a dashboard, matching the venue workspace,
even though it has one page today (owner's decision):

- **Sidebar**: logo, a "Platform admin" card, **Owner invites** (current),
  **Businesses** and **Activity log** marked "Coming soon" (not links), and
  **Venue workspace** at the bottom when you manage a venue. On a phone it opens
  as a drawer, like the venue sidebar.
- **Top bar**: menu toggle, "Platform / Owner invites", theme toggle, account menu.
- **Content**: the shared intro pattern (eyebrow "Platform", title "Owner
  invites", one line of description), then four summary cards (Waiting, Used,
  Expired, Revoked), then the invite list in a card titled "All invites".

The counts are computed from the loaded list, so they need no API work, and they
are hidden with the list when access is lost. Light and dark, built from
`@workspace/ui` and theme tokens.

**Create invite**: a button opening a dialog.

| Field | Rule |
|---|---|
| Email | optional, valid email. Blank means anyone with the link can use it; otherwise only an account with that email (which need not be verified) |
| Note | optional, at most 500 characters, private to admins |
| Expires in | 7, 14, 30 or 60 days, default 14 |

Blank fields are left out of the request (the API rejects `""` as an email).

After creating, the dialog shows the full link
(`window.location.origin` + the returned `path`), a **Copy link** button, the
expiry date, and: "Copy it now. This link can't be shown again." Only the
token's hash is stored, so this is literal. If copying fails, the link stays
selectable and a message says to copy it by hand.

**The link's lifetime.** The create call is not a TanStack mutation, so the
response never enters the query or mutation cache. The token lives only in the
dialog's own state and is dropped when the dialog closes or unmounts. It is never
logged, put in a URL or stored in the browser. While the request is in flight the
dialog cannot be dismissed, so a late result cannot land in a new dialog. The
create call has a 30 second timeout, so that lock always ends. Losing access
still closes the dialog at once.

**Uncertain results.** Nothing retries a create automatically. If it times out,
gets no response or gets a 5xx, the invite may exist with a link nobody received.
The dialog says so and the list refetches. It tells the admin to look for a new
waiting invite they created just now with the same email and note, to revoke that
one only, and, if they cannot tell which it is, to check with whoever created it
before revoking anything. Other waiting invites may be legitimate ones already
sent. A 4xx keeps the form filled and shows the reason. The list also refetches
after every successful create and revoke.

**Invite list**, newest first:

| Shows | Detail |
|---|---|
| For | the email, or "Anyone with the link"; the note underneath |
| Status | Waiting (`UNUSED`), Used (`REDEEMED`), Expired, Revoked |
| Dates | created (and by whom); expires, or redeemed |
| Business | the business name once used, or "Business removed" if it was since deleted |
| Action | **Revoke**, only while Waiting, behind a confirm dialog |

On a phone the table scrolls horizontally, like the venue tables.

**States**: skeleton while loading; error with a retry button; empty state with
the create button. A revoke that loses a race (`409 INVITE_USED`,
`INVITE_REVOKED`, `INVITE_EXPIRED`) shows the API's message and refetches. Submit
and revoke are disabled while in flight, so one click makes one invite.

**Losing access with the tab open.** The list holds emails and private notes, so
it does not use the query defaults: its key includes the user id, it refetches
on every window focus, it is dropped from the cache when the page is left, and it
never retries a 401 or 403. A 401 from list, create or revoke clears the list and
dialog and goes to `/sign-in`. A 403 clears them and shows that the account no
longer has platform admin access.

### Tests

- API: the new endpoint returns false for a normal user, true for an admin with
  no memberships, 401 signed out. `/users/me` keeps excluding the flag. A
  500-character note is accepted and 501 rejected.
- Web (node tests over `lib/`): form schema, request body omits blanks, link
  building, status labels, business fallback, which failures count as uncertain
  (timeout included) and which mean access was lost, robots list.
- By hand in a browser: menu item for admin and non-admin, create, copy, open
  the link, revoke, direct visit to `/platform` as a non-admin, close and reopen
  the dialog (no old link), sign out in a second tab then focus the first, phone
  width, dark mode.

## Constraints

- No schema change or migration. No new dependency.
- Invites are platform-level (no tenant), so this adds no tenant-scoped reads.
  The list's business name is visible to platform admins only.
- Sign-in does not return you to `/platform`; you go through the menu.

## Left to the builder

Component file split, skeleton shape, exact copy not quoted above.
