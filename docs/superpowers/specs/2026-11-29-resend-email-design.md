# Transactional email with Resend: design

Status: direction approved by the owner (2026-11-29): build now in sandbox mode with `onboarding@resend.dev`; a real sending domain comes later.

## Intent and why

Two needs share one piece of plumbing:

1. **Verified emails for password signups.** An unverified email/password user blocks a later Google sign-in with the same email (`account_not_linked`). Better Auth 1.7.18 links only when the local user's `emailVerified` is true (`requireLocalEmailVerified` defaults to true). The web app already offers real email/password signup (`apps/web/components/auth/auth-form.tsx`), so unverified users will keep appearing.
2. **Booking emails.** Players should get an email when their reservation changes state.

Both need email delivery, which the repo does not have today. `docs/BACKLOG.md` also lists guest checkout by email code as needing email delivery, so the mail service should be reusable.

## Goals

- One injectable `MailService` in the API, backed by Resend.
- Verification email on password signup.
- Unverified users can browse venues and courts but cannot reserve. Trying to reserve shows a "verify your email first" page with a resend option.
- Booking emails sent on reservation state changes (see Events).
- Venue-branded emails without per-tenant setup.

## Non-goals

- Per-tenant sending domains (backlog, see Later).
- Marketing email, passwordless or email-code sign-in, password reset (password reset can reuse the service later).
- A job queue or retry system.
- Rich templating libraries.

## Anti-goals

- A mail outage must never fail a reservation.
- Unverified users must not be locked out of browsing.
- The gate must not be web-only; the API enforces it.
- Marketing or bulk mail must never share the sending domain, so transactional reputation stays clean.

## Constraints

- Monorepo rules in `AGENTS.md` apply: thin controllers, services for decisions, DTOs, explicit return types, no `any`.
- Do not install dependencies or run migrations without the owner's approval. `resend` is installed with `npm install resend -w api`.
- New env vars go in `apps/api/.env.example` and in Vercel.
- `createAuth(prisma)` is a plain function called inside the `AuthModule.forRootAsync` `useFactory` (`apps/api/src/app.module.ts:49`). The factory can inject providers, so the mail service is passed in from there.
- `Venue.email` and `Venue.phone` exist but are nullable. No schema migration is needed.

## Approaches considered

**Gate for unverified users**

1. **API-level gate (chosen).** Sign-in stays open. Verification email is sent on signup. The reservation create endpoint returns 403 with code `EMAIL_NOT_VERIFIED` when `session.user.emailVerified` is false. The web app maps that code to a verify page.
2. Better Auth `requireEmailVerification: true`. Rejected: it blocks sign-in entirely, so unverified users could not browse.
3. Hide the Book button in the web app only. Rejected: trivially bypassed through the API.

**Sender model for multiple tenants**

1. **One platform domain, venue-branded display name and Reply-To (chosen).**
2. One Resend domain per tenant. Rejected for launch: DNS work per venue, plan limits on domains. Kept as a later option.

**Booking emails: sync vs queued**

1. **Send after the transaction commits, log failures, never throw (chosen).** No queue exists and volume is low.
2. A queue with retries. Deferred until volume or reliability needs it.

## Design

### Mail service

- `apps/api/src/mail/mail.module.ts` and `mail.service.ts`.
- `MailService.send({ to, subject, html, text, venue? })` chooses the sender and wraps the mail transport. It returns a result and does not throw on provider errors; it logs them.
- A `buildSender(mode, venue?, env = process.env)` function returns `{ from, replyTo? }`:
  - Platform mail: `"RallyHub" <no-reply@<MAIL_FROM_DOMAIN>>`.
  - Venue mail: `"<Venue name> via RallyHub" <bookings@<MAIL_FROM_DOMAIN>>`, Reply-To = `venue.email` when set, otherwise omitted.
  - This function is the single place a per-tenant domain would later plug in.
- Templates are plain TypeScript functions returning `{ subject, html, text }`, kept in `apps/api/src/mail/templates/`. Always include a text part. Escape all interpolated values.
- Env vars: `RESEND_API_KEY`, `MAIL_FROM_DOMAIN`. When `RESEND_API_KEY` is unset in local dev, the service logs the email to the console instead of sending, so dev works without a key.

### Sign-up verification

- In `createAuth`, accept the mail service and set `emailVerification: { sendOnSignUp: true, autoSignInAfterVerification: true, sendVerificationEmail }`. Do not set `requireEmailVerification`.
- `sendVerificationEmail` sends a platform-sender email containing the link Better Auth provides.
- Better Auth errors redirect to `${BETTER_AUTH_URL}/auth/error` (default `http://localhost:3000/auth/error`); the web page reads the `error` query parameter.
- Keep the `accountLinking` block already added (`trustedProviders: ['google']`).
- Web: the sign-up form shows a "check your inbox" state after signup, with a resend action. The reservation flow handles `EMAIL_NOT_VERIFIED` by showing a verify page with resend and a way back.
- The Google `account_not_linked` error should land on a friendly page via Better Auth's `onAPIError.errorURL`, saying the email already has an account and to verify it first.

### Reservation gate

- A guard or a check in the reservations service rejects unverified users with 403 `EMAIL_NOT_VERIFIED`. The contract type for the error code lives in `packages/shared`.
- Covered by an HTTP spec next to the existing reservation specs.

## Sandbox mode (no domain yet)

Resend only sends from `onboarding@resend.dev`, and only to the email of the Resend account owner, until a domain is verified. So:

- `MAIL_FROM_DOMAIN` unset and `RESEND_API_KEY` set means **sandbox mode**: the sender is `RallyHub <onboarding@resend.dev>` (venue emails: `<Venue> via RallyHub <onboarding@resend.dev>`), and every message is redirected to `MAIL_SANDBOX_TO` (the owner's address) with the subject prefixed `[for player@example.com]`, so every flow can be seen end to end. If `MAIL_SANDBOX_TO` is unset in sandbox mode, the email is logged and not sent.
- `RESEND_API_KEY` unset means **console mode**: nothing is sent; the full email is logged.
- `MAIL_FROM_DOMAIN` set means **live mode**: real senders and real recipients.
- Sandbox mode can never reach real players, so email verification cannot be enforced there. The gate is controlled by `EMAIL_VERIFICATION_REQUIRED` (default `false`). The API logs a loud warning at startup if it is `true` while not in live mode. Verification emails are still sent at signup in every mode.

## Events (final)

Sent to the reservation's player from the venue-branded sender, after the state change commits; none may fail or delay the request.

| Moment | To | Email |
|---|---|---|
| Reservation created (`AWAITING_PAYMENT`) | player | Received; how to pay; hold deadline in the venue timezone; reference |
| Player taps "I've paid" (`PAYMENT_SUBMITTED`) | venue (`venue.email`; skipped and logged if unset) | A payment is waiting for review, with player, slots, total, and a link to Payments |
| Venue confirms (`CONFIRMED`) | player | Confirmed: court, date and time in the venue timezone, reference, venue contact |
| Venue rejects (`CANCELLED`) | player | Cancelled, with the venue's reason if given, and the venue's contact |

Not sent: an "expired" email. The sweep runs once a day, so it would arrive up to a day late and the app already shows the state.

## Left to the builder

- Template wording and layout, within plain HTML.
- Where exactly each transition hooks in, and how to read the venue and user for each email.
- Whether the gate is a Nest guard or a service check.
- Test approach: a fake `MailService` in specs; no real sends in CI.

## Later

- Per-tenant sending domains: a per-tenant domain record, DNS verification flow, and a lookup inside `buildSender`.
- Password reset, guest checkout by email code, owner-invite delivery and staff review reminders, reusing `MailService`.
- A queue and retries if volume or reliability needs them. Check Resend's plan limits before launch sizing.
