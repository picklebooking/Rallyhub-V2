# Resend Email Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Send verification and booking emails through Resend, working today in sandbox mode with `onboarding@resend.dev` and switching to a real domain by config only.

**Architecture:** An injectable `MailService` with three modes (console, sandbox, live) chooses senders and recipients; pure template functions build the content; Better Auth sends the signup verification email through it; reservation transitions call it after commit and never fail because of it; the reservation create endpoint optionally rejects unverified users behind a flag.

**Tech Stack:** NestJS, Better Auth, Resend SDK, Next.js, Jest, `node:test`.

**Spec:** `docs/superpowers/specs/2026-11-29-resend-email-design.md`

**Split:** Codex owns Tasks 1 to 6 (API, config, docs). Claude owns Task 7 (all `apps/web`). One branch, explicit-path commits, no pushes.

## Global Constraints

- A mail failure (provider error, missing config, bad address) must never fail or noticeably delay a request; `MailService.send` returns a result and never throws. Send after the transaction commits.
- Modes: `RESEND_API_KEY` unset is **console** (log the full email); key set and `MAIL_FROM_DOMAIN` unset is **sandbox** (`onboarding@resend.dev`, redirect every message to `MAIL_SANDBOX_TO` with subject prefix `[for <original recipient>]`, log and skip if `MAIL_SANDBOX_TO` is unset); `MAIL_FROM_DOMAIN` set is **live**.
- `EMAIL_VERIFICATION_REQUIRED` defaults to `false`. Verification emails are sent at signup in every mode. If the flag is `true` outside live mode, log a loud startup warning.
- Escape every interpolated value in HTML; always include a text part. Times are formatted in the venue timezone.
- Never log secrets or full tokens in the verification link. Console mode may log the link, with a note that it is dev only (verification links are needed to test locally).
- No schema or migration changes. Installing `resend` is a stop-gate: tell the owner the command (`npm install resend -w api`) and wait for approval; do not run it.
- Specs use a fake mail transport; no real sends in CI. API specs need `TEST_DATABASE_URL`; run with `R2_ENABLED=false`.
- Update `apps/api/.env.example` for every new variable. Commit explicit paths only, no attribution lines, never push.

## Review Focus

- A throwing or slow provider does not fail a reservation create, confirm, reject or "I've paid".
- Sandbox mode never addresses a real player; the subject carries the intended recipient.
- A venue with no `email` does not break the "I've paid" flow (skipped and logged).
- Verification gate is off by default and a 403 `EMAIL_NOT_VERIFIED` only when enabled and the user is unverified.
- Template output escapes names, venue names and rejection reasons.
- Emails use the venue timezone and the right reference.

## Task 0: Start clean

- [ ] Start from `main` once PR #52 is merged: `git switch main && git pull --ff-only`, no tracked changes, `git switch -c feat/resend-email`. Commit the spec and this plan first as `docs: add resend email design and plan`.

## Task 1: Dependency (owner gate)

- [ ] Stop and report: `npm install resend -w api`. Wait for the owner's go-ahead. Then commit the `package.json` and lockfile change as `chore(api): add resend`.

## Task 2: Mail core

**Files:** `apps/api/src/mail/mail.module.ts`, `mail.service.ts`, `mail.config.ts`, `mail.service.spec.ts`, `mail.config.spec.ts`.

**Interfaces (produces):**
- `getMailMode(env): "console" | "sandbox" | "live"` and `buildSender(mode, venue?: { name: string; email: string | null }): { from: string; replyTo?: string }` (platform: `RallyHub`; venue: `<Venue> via RallyHub`, Reply-To = `venue.email` when set).
- `MailService.send(message: { to: string; subject: string; html: string; text: string; venue?: { name: string; email: string | null } }): Promise<{ status: "sent" | "logged" | "skipped" | "failed" }>`. Applies sandbox redirection; never throws.
- `MailModule` exported and importable by `AuthModule`/`ReservationsModule`.

- [ ] Specs first: each mode picks the right sender and recipient; sandbox subject prefix and redirect; sandbox with no `MAIL_SANDBOX_TO` skips; provider error and timeout return `failed` without throwing; HTML is not required to be valid but the text part is always present; startup warning when the verification flag is on outside live mode.
- [ ] Implement with an injectable transport interface so specs pass a fake; Resend client behind it. Add `RESEND_API_KEY`, `MAIL_FROM_DOMAIN`, `MAIL_SANDBOX_TO`, `EMAIL_VERIFICATION_REQUIRED` to `.env.example`.
- [ ] Commit as `feat(api): add mail service with sandbox mode`.

## Task 3: Templates

**Files:** `apps/api/src/mail/templates/*.ts`, `templates.spec.ts`.

**Interfaces (produces):** pure functions returning `{ subject, html, text }`: `verificationEmail({ name, url })`, `reservationReceivedEmail(ctx)`, `paymentSubmittedVenueEmail(ctx)`, `reservationConfirmedEmail(ctx)`, `reservationRejectedEmail(ctx)` where `ctx` carries player name, venue (name, email, phone), reference, items (court, start, end), total, hold deadline, reason, and the venue timezone.

- [ ] Specs: each template contains the reference, venue name and venue-timezone times; interpolated values are escaped (a `<script>` in a name or reason is neutralised); text part present; rejection reason optional.
- [ ] Implement plain HTML templates sharing one small layout helper; commit as `feat(api): add transactional email templates`.

## Task 4: Signup verification

**Files:** `apps/api/src/auth/auth.ts`, `apps/api/src/app.module.ts` (factory injection), specs.

- [ ] Change `createAuth(prisma)` to also receive the mail service; set `emailVerification: { sendOnSignUp: true, autoSignInAfterVerification: true, sendVerificationEmail }` where the sender uses `verificationEmail`; keep `accountLinking` and do not set `requireEmailVerification`. Set `onAPIError.errorURL` through a tested helper to `${BETTER_AUTH_URL}/auth/error` (default `http://localhost:3000/auth/error`), the Task 7 web page path for `?error=<code>`.
- [ ] Specs: signing up calls the mail transport once with the platform sender and the verification link; Google link behavior unchanged; existing auth specs still pass.
- [ ] Commit as `feat(api): send email verification on signup`.

## Task 5: Reservation gate and booking emails

**Files:** `packages/shared/api/reservations.d.ts` (add `EMAIL_NOT_VERIFIED` to `ReservationErrorCode`), reservation services and transitions, specs.

- [ ] Gate: when `EMAIL_VERIFICATION_REQUIRED === "true"` and `session.user.emailVerified` is false, reservation create returns 403 `{ code: "EMAIL_NOT_VERIFIED" }` (before any slot work). Spec both settings.
- [ ] Hooks, each after commit and wrapped so errors are swallowed and logged: created sends `reservationReceivedEmail` to the player; `mark-paid` sends `paymentSubmittedVenueEmail` to the venue (skipped and logged if `venue.email` is null); confirm sends `reservationConfirmedEmail`; reject sends `reservationRejectedEmail`. Do not send on expiry.
- [ ] Specs with a fake mail transport: each event sends the right template to the right recipient; a throwing transport does not change the HTTP result or the stored status; a venue without an email still completes "I've paid".
- [ ] Run `mail`, `auth`, `reservations`, `reservation-payments` specs and `npm run test -w api` for the touched suites; lint 0 errors; `npm run build -w api`. Commit as `feat(api): send booking emails and gate unverified reservations`.

## Task 6: Docs

- [ ] Write `docs/EMAIL.md`: the three modes, which variables select them, how to test in sandbox with your own address, the exact steps to go live (buy a domain, add Resend's DNS records, set `MAIL_FROM_DOMAIN`, set `EMAIL_VERIFICATION_REQUIRED=true`, remove `MAIL_SANDBOX_TO`), and the limits (one-day sweep, no expiry email, sandbox delivers only to the Resend account owner). Commit as `docs: document email setup`.

## Task 7: Web (Claude)

- [ ] Sign-up shows a "check your inbox" state with a resend action; sign-in for an unverified account offers resend.
- [ ] The reservation flow maps `EMAIL_NOT_VERIFIED` to a clear "verify your email first" page with resend and a way back, keeping the selected slots.
- [ ] A friendly auth error page for `account_not_linked` (explains the email already has an account and to verify it first) and a "you're verified" landing.
- [ ] Tests for the pure mapping helpers; typecheck, lint, build.

## Review Acceptance Checklist

- [ ] No mail failure changes any reservation outcome.
- [ ] Sandbox sends only to `MAIL_SANDBOX_TO` and labels the intended recipient; console mode sends nothing.
- [ ] Verification is off by default; with the flag on, unverified users get 403 `EMAIL_NOT_VERIFIED` from the API.
- [ ] Four booking events send the right email to the right party; no expiry email.
- [ ] `docs/EMAIL.md` explains the switch to a real domain.
