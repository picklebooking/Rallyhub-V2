# Forgot Password Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** A user can reset a forgotten password by email.

**Architecture:** Better Auth's built-in reset flow, sent through the existing `MailService`, with two new web pages.

**Tech Stack:** Better Auth 1.7.18, NestJS, Next.js, React Hook Form, Zod, shadcn components from `@workspace/ui`.

**Spec:** `docs/superpowers/specs/2026-12-13-forgot-password-design.md`

## Global Constraints

- Branch `feat/storefront-p1`. Commit locally; do not push. No Claude attribution.
- No new dependencies, no migrations.
- Link expires in 3600 seconds; reset revokes all sessions; minimum password length stays Better Auth's default 8.
- The request screen always says "If an account exists, we sent a link."
- The send is awaited. A failed send is logged and never changes the response.
- Never log the reset URL or token.

## Review Focus

- Turnstile on: the reset request must carry the token and be checked. Confirm which path 1.7.18's captcha plugin protects; if the default list misses `/request-password-reset`, configure it.
- Mail provider down: same message to the user, error logged.
- Google-only account: reset adds a password to the same user, no duplicate user.
- Unverified account: verified after reset.
- Expired, reused or missing token: the "link doesn't work" state, not a generic error.

---

### Task 1: API

**Files:** `apps/api/src/auth/auth.ts`, `auth.spec.ts`, create `apps/api/src/mail/templates/reset-password-email.ts`, `templates/index.ts`, `templates.spec.ts`.

**Produces:** `resetPasswordEmail(input: { name: string; url: string }): EmailTemplate` (subject `Reset your RallyHub password`, says the link works for one hour, escapes name and URL like `verification-email.ts`).

- [x] Write failing tests: template; known email sends once, unknown sends nothing and returns the same body; a throwing mail service gives the same success response; token used twice fails; sessions revoked; `emailVerified` true afterwards; a failing verification update does not fail the reset; Google-only user ends with a credential account. These must run locally without `TEST_DATABASE_URL` (Better Auth's memory adapter is fine), not be skipped.
- [x] Run, expect FAIL.
- [x] Add to `createAuth`: `emailAndPassword.sendResetPassword`, `resetPasswordTokenExpiresIn: 3600`, `revokeSessionsOnPasswordReset: true`, `onPasswordReset` setting `emailVerified` for the `user.id` it is given.
- [x] Run `npm run test -w api -- auth templates`, expect PASS. Commit `feat(api): password reset by email`.

### Task 2: Web

**Files:** `apps/web/lib/validations/auth.ts` and a test under `lib/`, `components/auth/auth-form.tsx` ("Forgot password?" link, sign-in mode only), create `app/(site)/forgot-password/page.tsx`, `app/(site)/reset-password/page.tsx` and their components under `components/site/auth/`.

**Produces:** `forgotPasswordSchema`, `resetPasswordSchema`.

- [x] Write failing schema tests (bad email; password of 7 and 129 characters rejected, 8 accepted). Run `npm run test -w web`, expect FAIL, implement, PASS.
- [x] Forgot page: `authClient.requestPasswordReset({ email, redirectTo: "/reset-password" })` with the Turnstile header as `auth-form.tsx` does; reset the widget after an error; request errors (captcha, rate limit, network) show "Couldn't send that. Try again in a minute."
- [x] Reset page: `?token=` shows the form (`authClient.resetPassword({ newPassword, token })`); `?error=` or no token shows the expired-link state with a link to `/forgot-password`; success links to `/sign-in`. Metadata `robots` noindex/nofollow and `referrer: "no-referrer"` on the reset page, noindex on the forgot page.
- [x] Match the existing auth pages' layout, in light and dark.
- [x] Run web test, typecheck, lint, build. Commit `feat(web): forgot and reset password pages` with the spec and this plan.

## Execution notes

- Added a focused `auth/password-reset.spec.ts` using the installed memory adapter. Its seven reset/captcha tests run without TEST_DATABASE_URL; the auth/templates/mail test selection passed 49 tests (19 existing database tests skipped).
- The existing MailService console transport logged full bodies, conflicting with the reset-token logging constraint. Added a sensitive-mail flag and regression test so reset bodies are suppressed in console mode while live delivery is unchanged. Delivery failure logs contain no URLs, tokens or provider payloads.
- Better Auth 1.7.18 already protects `/request-password-reset` in the captcha plugin. Missing and invalid captcha tokens were rejected; a mocked verified token reached the handler. A Google-only user gained a credential account without a duplicate user.
- Web: 277 tests, typecheck, lint and build passed. Targeted API lint passed. HTTP checks passed for both recovery routes, missing-token state, noindex/no-referrer and the sign-in recovery link.
- Interactive browser/theme screenshots and a real email-provider round trip were not run: the browser Node REPL tool is unavailable. The forms reuse AuthStatusPage and shared theme tokens; reset behavior was exercised in memory rather than changing a real account password.
- No dependencies installed, migrations, push or PR changes. The pre-existing next-env.d.ts change and unrelated feature audit document remain outside commits.
