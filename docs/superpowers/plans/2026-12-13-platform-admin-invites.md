# Platform Admin Owner Invites Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A platform admin creates, lists and revokes owner invites from `/platform`, reached from the account menu.

**Architecture:** One new read-only endpoint tells the web whether the signed-in user is a platform admin. The web gets its own `app/(platform)` area, outside the venue layout, that uses the existing `admin/owner-invites` API. Pure rules (form, link, failure kinds) live in `lib/` where node tests reach them.

**Tech Stack:** NestJS 11 + Jest; Next.js App Router, TanStack Query, React Hook Form + Zod, `@workspace/ui`; `node:test` for web.

**Spec:** `docs/superpowers/specs/2026-12-13-platform-admin-invites-design.md`

## Global Constraints

- No schema change, migration or new dependency.
- Every `admin/owner-invites` route keeps its own `assertPlatformAdmin`; the web gate is convenience only.
- `GET /users/me` must keep excluding the admin flag.
- The invite token is never cached by TanStack Query, logged, put in a URL the app navigates to, or stored in the browser.
- Light and dark mode, theme tokens only, `@workspace/ui` primitives, usable at phone width.
- Web files tested by `node --experimental-strip-types` use relative imports with `.ts` extensions (no `@/`), and `import type` for `@workspace/shared`.
- No Claude attribution lines in commits or the PR.

## Review Focus

- A second tab signs out, then the admin returns: the list, links and dialog must disappear (Task 4; checked by hand).
- A create that times out or 500s: no automatic retry, recovery advice shown, list refetched (Tasks 2, 4).
- Email typed with spaces or capitals, or left as spaces only: trimmed, or omitted when blank (Task 2).
- A used invite whose business was deleted: "Business removed", not a crash or blank (Task 2).
- A double click on Create or Revoke: one request (Task 4).

---

### Task 1: API platform access and note limit

**Files:**
- Create: `packages/shared/api/platform.d.ts`; Modify: `packages/shared/index.d.ts`
- Modify: `apps/api/src/me/me.controller.ts`, `apps/api/src/me/me.service.ts`, `apps/api/src/owner-invites/dto/create-owner-invite.dto.ts`
- Test: `apps/api/src/me/me.service.spec.ts` (new), `apps/api/src/me/me.http.spec.ts`, `apps/api/src/owner-invites/owner-invites-admin.http.spec.ts`, `apps/api/src/owner-invites/dto/create-owner-invite.dto.spec.ts` (new)

**Interfaces:**
- Produces: `type PlatformAccessResponse = { isPlatformAdmin: boolean }`; `GET /v1/me/platform-access`; `MeService.platformAccess(userId: string): Promise<PlatformAccessResponse>`.

- [ ] **Step 1: Write the failing tests**

`me.service.spec.ts`: build `MeService` with stubbed repositories.
`'reports platform admin from the database for the session user'`: `isPlatformAdmin` stub resolves `true` → result `{ isPlatformAdmin: true }`, stub called with the user id. Same with `false`.

`create-owner-invite.dto.spec.ts`, using `plainToInstance` + `validate`:
`'accepts a 500 character note'` → no errors; `'rejects a 501 character note'` → one error on `note`.

`me.http.spec.ts` (DB suite), `'platform access'`: signed out → 401; a fresh user → `{ isPlatformAdmin: false }`; after `fixtures.makePlatformAdmin`, the same user with no memberships → `{ isPlatformAdmin: true }`.

`owner-invites-admin.http.spec.ts`: a 501 character `note` → 400.

- [ ] **Step 2: Run** `npm run test -w api -- "me.service|create-owner-invite"`. Expected: FAIL (`platformAccess` is not a function; 501 note accepted).

- [ ] **Step 3: Implement**

`platformAccess` calls `AuthorizationRepository.isPlatformAdmin(userId)` (already injected in `MeService`). The controller adds `@Get('platform-access')` taking only `@Session()`. Add `@MaxLength(500)` to `note`. Export the shared type from `index.d.ts`.

- [ ] **Step 4: Run** `npm run test -w api` and `npm run build -w api`. Expected: PASS; DB suites skip without `TEST_DATABASE_URL` and run in CI.

- [ ] **Step 5: Commit** `feat(api): expose platform admin access and limit invite notes`

---

### Task 2: Web invite rules

**Files:**
- Create: `apps/web/lib/validations/owner-invite.ts`, `apps/web/lib/platform/owner-invites.ts`
- Test: `apps/web/lib/validations/owner-invite.test.mts`, `apps/web/lib/platform/owner-invites.test.mts`

**Interfaces (Produces):**
```ts
// lib/validations/owner-invite.ts
export const EXPIRY_DAYS = ["7", "14", "30", "60"] as const
export const ownerInviteSchema // { email: string; note: string; expiresInDays: (typeof EXPIRY_DAYS)[number] }
export type OwnerInviteValues
export const ownerInviteDefaults: OwnerInviteValues // "", "", "14"
export function toCreateInviteRequest(values: OwnerInviteValues): CreateOwnerInviteRequest

// lib/platform/owner-invites.ts
export function inviteLink(origin: string, path: string): string
export type InviteFailure = "signed-out" | "forbidden" | "uncertain" | "rejected"
export function inviteFailure(statusCode: number | null): InviteFailure
export const INVITE_STATUS: Record<OwnerInviteStatus, { label: string; tone: "info" | "ok" | "neutral" | "bad" }>
export function businessLabel(invite: Pick<OwnerInviteSummary, "status" | "tenant">): string
export function inviteCounts(invites: Pick<OwnerInviteSummary, "status">[]): Record<OwnerInviteStatus, number>
```

- [ ] **Step 1: Write the failing tests**

Form and body:
- `'omits blank email and note'`: `{ email: "  ", note: "", expiresInDays: "14" }` → `{ expiresInDays: 14 }`.
- `'trims and lowercases the email'`: `" Jef@Example.COM "` → `"jef@example.com"`, and the schema accepts it.
- `'rejects a bad email'`: `"jef@"` fails on `email`.
- `'limits the note to 500 characters'`: 500 passes, 501 fails on `note`.

Rules:
- `inviteLink("https://rallyhub-two.vercel.app", "/onboard?invite=abc")` equals `"https://rallyhub-two.vercel.app/onboard?invite=abc"`.
- `inviteFailure`: `401` → `"signed-out"`; `403` → `"forbidden"`; `null`, `500`, `503`, `408` → `"uncertain"`; `400`, `409`, `429` → `"rejected"`. `null` stands for timeout or no response.
- `INVITE_STATUS` labels: `UNUSED` "Waiting" (info), `REDEEMED` "Used" (ok), `EXPIRED` "Expired" (neutral), `REVOKED` "Revoked" (bad).
- `inviteCounts`: `[]` → all four zero; two `UNUSED` and one `REDEEMED` → `{ UNUSED: 2, REDEEMED: 1, EXPIRED: 0, REVOKED: 0 }`.
- `businessLabel`: redeemed with tenant → its name; redeemed with `tenant: null` → `"Business removed"`; any other status → `"—"`.

- [ ] **Step 2: Run** `npm run test -w web`. Expected: FAIL (modules not found).
- [ ] **Step 3: Implement** the two modules.
- [ ] **Step 4: Run** `npm run test -w web`. Expected: PASS.
- [ ] **Step 5: Commit** `feat(web): add owner invite form and status rules`

---

### Task 3: Web access, menu item and area

**Files:**
- Create: `apps/web/lib/api/platform.ts`, `apps/web/lib/auth/platform-access.server.ts`, `apps/web/hooks/platform/use-platform-access.ts`, `apps/web/app/(platform)/platform/page.tsx`, `apps/web/app/(platform)/layout.tsx`, `apps/web/components/platform/platform-shell.tsx`
- Modify: `apps/web/components/auth/account-menu.tsx`, `apps/web/lib/auth/current-dashboard-user.ts`, `apps/web/lib/site/seo.ts`
- Test: `apps/web/lib/site/seo.test.mts`

**Interfaces:**
- Consumes: `PlatformAccessResponse`, `GET /v1/me/platform-access` (Task 1).
- Produces: `getPlatformAccess(): Promise<PlatformAccessResponse>`; `requirePlatformAdmin(): Promise<void>` (401 → `redirect("/sign-in")`, false → `notFound()`, other errors rethrown); `usePlatformAccess()`; `PlatformShell({ user, children })`; `getCurrentDashboardUser(): Promise<CurrentUserResponse>`.

- [ ] **Step 1: Update the test** in `seo.test.mts`: the disallow list is `["/venue-admin", "/dashboard", "/settings", "/platform"]`. Run `npm run test -w web`, expect FAIL, then add the entry in `seo.ts` and expect PASS.
- [ ] **Step 2: Gate and layout.** `requirePlatformAdmin` follows `requireVenueWorkspace` in `workspace-access.server.ts` (`redirect` outside the `try`). The layout sets `robots: { index: false, follow: false }`, calls it, loads the user, and wraps children in `BrandThemeProvider` + `PlatformShell`.
- [ ] **Step 3: Shell and page.** `PlatformShell` copies the structure of `venue-workspace-shell.tsx` (same root classes, skip link, 248px `aside`, phone drawer with backdrop, `main`); put the sidebar and top bar in `components/platform/platform-sidebar.tsx` and `platform-topbar.tsx`. Sidebar: `RallyHubLogo` linking `/`, a "Platform admin" card, **Owner invites** with `aria-current="page"`, **Businesses** and **Activity log** as non-links wrapped in `ComingSoon`, and **Venue workspace** at the bottom when `useManagedVenues()` returns a venue. Do not reuse the venue sidebar or topbar components: they depend on a selected venue. Top bar: menu toggle, "Platform / Owner invites", `ThemeToggle`, `AccountMenu` with `contentClassName="site-theme font-workspace"`; call `useAutoThemeSync()`. Page renders `PageHeader` with eyebrow "Platform", title "Owner invites", description "Invite a venue owner and track each link."
- [ ] **Step 4: Menu item.** `usePlatformAccess` is a `useQuery` with `retry: false`, `staleTime: 5 * 60_000`. `AccountMenu` renders **Platform admin** (`ShieldCheckIcon`, `href="/platform"`) after the Venue workspace item, on its own condition `access.data?.isPlatformAdmin`.
- [ ] **Step 5: Run** `npm run typecheck -w web && npm run lint -w web && npm run build -w web`. Expected: PASS.
- [ ] **Step 6: Commit** `feat(web): add the platform admin area and menu item`

---

### Task 4: Invite list, revoke and create

**Files:**
- Modify: `apps/web/lib/api/owner-invites.ts`, `apps/web/app/(platform)/platform/page.tsx`
- Create: `apps/web/hooks/platform/use-owner-invites.ts`, `apps/web/components/platform/owner-invites-page.tsx`, `apps/web/components/platform/invite-table.tsx`, `apps/web/components/platform/create-invite-dialog.tsx`, `apps/web/components/platform/revoke-invite-dialog.tsx`

**Interfaces:**
- Consumes: Task 2 rules; `PlatformShell`, page (Task 3); existing `inviteRequest`, `OwnerInviteApiError`.
- Produces:
```ts
listOwnerInvites(): Promise<ListOwnerInvitesResponse>
createOwnerInvite(body: CreateOwnerInviteRequest): Promise<CreateOwnerInviteResponse> // timeout: 30_000
revokeOwnerInvite(id: string): Promise<void>
useOwnerInvites(userId: string) // key ["platform", "owner-invites", userId]
// page.tsx passes userId from getCurrentDashboardUser() to <OwnerInvitesPage userId />
// both dialogs report: onAccessLost(kind: "signed-out" | "forbidden"), onChanged(): void
```

- [ ] **Step 1: API and query.** The query sets `staleTime: 0`, `gcTime: 0`, `refetchOnWindowFocus: "always"`, and retries once only when `inviteFailure` is `"uncertain"`. The status passed to `inviteFailure` is `error.statusCode` for `OwnerInviteApiError`, else `null`.
- [ ] **Step 2: Page states.** Check access loss before rendering data, because TanStack keeps old data after a failed refetch. `"signed-out"`: `removeQueries(["platform"])` and `router.replace("/sign-in")`. `"forbidden"`: render only "This account no longer has platform admin access." Otherwise skeleton, error with **Try again**, empty state with **Create invite**, or the table. Dialogs live inside the has-access branch so losing access unmounts them.
- [ ] **Step 3: Summary cards and table.** `StatGrid` with four `StatCard`s (Waiting, Used, Expired, Revoked) from `inviteCounts`, rendered only in the has-access branch. Then the table under a "All invites" header: `TableCard`, `TH_CLASS`/`TD_CLASS`/`TR_CLASS`, `min-w-[780px]`, `StatusChip` from `INVITE_STATUS`. Columns: For (email or "Anyone with the link", note underneath), Status, Created (date and creator name), Expires or Redeemed date, Business (`businessLabel`), **Revoke** only for `UNUSED`.
- [ ] **Step 4: Revoke dialog.** Uses `DIALOG_*` styles. Disabled while pending. Success or `409`: toast the result or the API message, then `onChanged()` (refetch). 401/403: `onAccessLost`.
- [ ] **Step 5: Create dialog.** Calls `createOwnerInvite` directly from `handleSubmit`; **no `useMutation`**. Result lives in `useState` inside the dialog content, which unmounts on close. While submitting, ignore `onOpenChange(false)`, escape and outside clicks, and disable the close and submit buttons. Success: `onChanged()`, then show the link (`inviteLink(window.location.origin, result.path)`) in a read-only input, **Copy link**, expiry date and "Copy it now. This link can't be shown again." A failed clipboard write shows "Couldn't copy. Select the link and copy it by hand."
  Failures: `"rejected"` keeps the form and shows the API message. `"uncertain"` calls `onChanged()` and shows: "The invite may have been created. Look for a new waiting invite you made just now with this email and note, and revoke only that one. If you can't tell which it is, check with whoever created it before revoking anything."
- [ ] **Step 6: Run** `npm run test -w web && npm run typecheck -w web && npm run lint -w web && npm run build -w web`. Expected: PASS.
- [ ] **Step 7: Check by hand** (local app, platform admin account):
  1. Menu shows **Platform admin**; it does not for another account, and `/platform` is the 404 page for them.
  2. Create with and without an email; copy; open the link in a private window and see onboarding.
  3. Close and reopen the dialog: empty form, no old link.
  4. Revoke a waiting invite; its row says Revoked.
  5. Sign out in a second tab, focus the first: the list is gone and `/sign-in` shows.
  6. Stop the API, create: recovery message, one request in the network tab.
  7. Phone width and dark mode.
- [ ] **Step 8: Commit** `feat(web): manage owner invites from the platform page`

---

### Task 5: Docs

**Files:** Modify `docs/OWNER-INVITES.md`, `README.md`

- [ ] **Step 1:** In `OWNER-INVITES.md`, make `/platform` the main way to create, list and revoke, keep the API routes as the alternative, and state that Postman password sign-in does not work against production because of the CAPTCHA. In `README.md`, the **Platform admins** line says they create and revoke owner invites at `/platform`.
- [ ] **Step 2: Commit** `docs: describe the platform admin page`
