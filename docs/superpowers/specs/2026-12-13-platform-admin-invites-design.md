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
  admin** under **Venue workspace** when the access query returns true. It shows
  nothing while loading or on error.

### Web: the page

Route `/platform`. A plain header (logo linking home, theme toggle, account
menu), then the shared intro pattern: eyebrow "Platform", title "Owner
invites", one line of description. No sidebar while there is one page. Light and
dark, usable on a phone, built from `@workspace/ui` and theme tokens.

**Create invite**: a button opening a dialog.

| Field | Rule |
|---|---|
| Email | optional, valid email. Blank means anyone with the link can use it |
| Note | optional, at most 500 characters, private to admins |
| Expires in | 7, 14, 30 or 60 days, default 14 |

Blank fields are left out of the request (the API rejects `""` as an email).

After creating, the dialog shows the full link
(`window.location.origin` + the returned `path`), a **Copy link** button, the
expiry date, and: "Copy it now. This link can't be shown again." Only the
token's hash is stored, so this is literal. The link is never logged, put in a
URL or persisted in browser storage, and is dropped when the dialog closes.
If copying fails, the link stays selectable and a message says to copy it by hand.

**Invite list**, newest first:

| Shows | Detail |
|---|---|
| For | the email, or "Anyone with the link"; the note underneath |
| Status | Waiting (`UNUSED`), Used (`REDEEMED`), Expired, Revoked |
| Dates | created (and by whom); expires, or redeemed |
| Business | the business name once used |
| Action | **Revoke**, only while Waiting, behind a confirm dialog |

On a phone the table scrolls horizontally, like the venue tables.

**States**: skeleton while loading; error with a retry button; empty state with
the create button. A revoke that loses a race (`409 INVITE_USED`,
`INVITE_REVOKED`, `INVITE_EXPIRED`) shows the API's message and refetches. A 403
means access was removed mid-session: show that message, not a retry loop. A
failed create keeps the form filled and shows the reason. Submit and revoke are
disabled while in flight, so one click makes one invite.

### Tests

- API: the new endpoint returns false for a normal user, true for an admin,
  401 signed out. `/users/me` keeps excluding the flag.
- Web (node tests over `lib/`): form schema, request body omits blanks, link
  building, status labels, robots list.
- By hand in a browser: menu item for admin and non-admin, create, copy, open
  the link, revoke, direct visit to `/platform` as a non-admin, phone width,
  dark mode.

## Constraints

- No schema change or migration. No new dependency.
- Invites are platform-level (no tenant), so this adds no tenant-scoped reads.
  The list's business name is visible to platform admins only.
- Sign-in does not return you to `/platform`; you go through the menu.

## Left to the builder

Component file split, skeleton shape, exact copy not quoted above.
