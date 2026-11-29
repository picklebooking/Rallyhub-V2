# Email delivery

RallyHub sends signup verification messages and reservation updates through the
API. Reservation emails cover a new reservation, payment submitted, confirmed,
and rejected. They are sent after the database write commits; a mail failure
does not undo or fail the booking action.

## Delivery modes

The API selects a mode from `RESEND_API_KEY` and `MAIL_FROM_DOMAIN`:

| Configuration | Mode | Behavior |
| --- | --- | --- |
| `RESEND_API_KEY` unset | Console | Sends nothing. The API logs the email content for local development. Verification links may appear in these local logs. |
| API key set, domain unset | Sandbox | Sends through Resend's `onboarding@resend.dev` sender. Every message is redirected to `MAIL_SANDBOX_TO`; the subject identifies the intended recipient. If `MAIL_SANDBOX_TO` is unset, messages are skipped. Resend's sandbox sender only delivers to the Resend account owner. |
| API key and domain set | Live | Sends to the actual recipient. Platform mail comes from `no-reply@MAIL_FROM_DOMAIN`; venue mail comes from `bookings@MAIL_FROM_DOMAIN`. A venue's email is used as Reply-To when available. |

The API uses these variables in `apps/api/.env` or the deployment environment:

```dotenv
RESEND_API_KEY=
MAIL_FROM_DOMAIN=
MAIL_SANDBOX_TO=
EMAIL_VERIFICATION_REQUIRED=false
```

`EMAIL_VERIFICATION_REQUIRED` defaults to `false`. Signup verification mail is
sent in every mode, but reservation creation is blocked for an unverified user
only when this value is `true`. Enabling it outside live mode logs a startup
warning; console mode cannot deliver to users and sandbox mode only delivers to
the Resend account owner.

## Test with the Resend sandbox

1. Create a Resend API key and set `RESEND_API_KEY` in `apps/api/.env`.
2. Leave `MAIL_FROM_DOMAIN` empty so the API remains in sandbox mode.
3. Set `MAIL_SANDBOX_TO` to the email address of the Resend account owner.
4. Keep `EMAIL_VERIFICATION_REQUIRED=false` for general local testing. Set it
   to `true` only when testing the verification gate, and use the Resend account
   owner's address for the signup.
5. Restart the API, sign up, then check the Resend account owner's inbox. The
   subject starts with `[for <intended recipient>]` so sandbox messages can be
   distinguished. Reservation messages are redirected the same way.

Without a Resend API key, the API stays in console mode and prints messages to
its local log instead of sending them.

## Go live

1. Buy or select a domain you control and add it to the Resend account.
2. Publish the DNS records Resend provides for domain verification and sending
   (including the requested SPF and DKIM records). Wait for Resend to verify the
   domain.
3. Create a production Resend API key and set `RESEND_API_KEY` in the production
   API environment.
4. Set `MAIL_FROM_DOMAIN` to the verified sending domain. The API uses
   `no-reply@<domain>` for platform messages and `bookings@<domain>` for venue
   messages.
5. Set `EMAIL_VERIFICATION_REQUIRED=true` after confirming verification emails
   reach the intended users.
6. Remove `MAIL_SANDBOX_TO` from the production environment. It is ignored in
   live mode, but should not be used as a production recipient override.
7. Restart or redeploy the API and test signup verification plus a reservation
   notification with a real recipient address.

## Current limits

- Reservation expiry is processed by the existing daily sweep. There is no
  email when a payment hold expires.
- Email is best effort: provider failures are logged and do not change a
  reservation's status or the response to the booking action.
- Sandbox delivery is limited to the Resend account owner's address; it does
  not test delivery to arbitrary player or venue addresses.
- Local console mode can include the verification link in logs so local
  developers can finish the flow. Treat those logs as sensitive and do not use
  console mode for production.
