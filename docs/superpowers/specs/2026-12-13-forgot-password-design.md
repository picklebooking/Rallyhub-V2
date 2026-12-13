# Forgot password: design

## Intent
A player or venue user who forgets their password currently has no way back in. Follow the flow already used in Fern.

## Goals and non-goals
- Goal: request a link by email, set a new password, sign out other sessions.
- Non-goal: account settings, changing password while signed in, passwordless sign-in.
- Anti-goal: the reset screen saying whether an email has an account.

## Approaches
1. **Better Auth emailed reset link (chosen).** Built in; same as Fern.
2. Emailed one-time code. Needs another plugin and screen for no clear gain.

## Design
- API (`apps/api/src/auth/auth.ts`): `sendResetPassword` through `MailService` with a new template; link expires in 1 hour; `revokeSessionsOnPasswordReset: true`.
- A completed reset marks the email verified, since the link proves ownership. This is not built in: use the server `onPasswordReset` hook, for the user from the validated token only. If that update fails, the password change still stands and the error is logged.
- Sign-in page: "Forgot password?" link to `/forgot-password`, which takes an email (with the existing Turnstile widget) and always answers "If an account exists, we sent a link."
- `/reset-password`: new password form; separate state for an expired or used link; on success, link to sign in. The page is `noindex` and sends no referrer, as its URL carries a token.
- Forms use React Hook Form and Zod; both light and dark.
- The send is awaited, so it completes on Vercel with no new dependency. Accepted limit: a known email answers a little slower than an unknown one. Sign-up already reports that an email is taken, so hiding the timing would protect nothing until that changes. The message shown is the same either way, including when the send fails.
- Better Auth's built-in rate limit for reset requests stays.
- Google-only accounts: a reset is expected to add a password to the same account. The builder must confirm this with a test; if it does not, stop and ask.

## Testing
Known and unknown email, expired and reused token, sessions revoked, verified flag set on a previously unverified account, Google-only account, delayed and failing mail.
