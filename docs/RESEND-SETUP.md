# Setting up Resend (sandbox, no domain)

You will end up with an API key and two lines in `apps/api/.env`. Takes about five minutes.

## 1. Create the account

1. Go to https://resend.com and sign up. **Use the email you want test emails to arrive at.** In sandbox mode Resend only delivers to the address on this account, and the app redirects every email there.
2. Confirm the email Resend sends you, then log in.

## 2. Create an API key

1. In the dashboard, open **API Keys** (left sidebar).
2. Click **Create API Key**.
3. Name: `rallyhub-dev` (make a second one, `rallyhub-prod`, later for Vercel).
4. Permission: **Sending access** is enough. You do not need full access.
5. Domain: leave it on the default, since you have no domain yet.
6. Click **Add**, then **copy the key now**. It starts with `re_` and Resend shows it only once. If you lose it, create a new one.

Keep it secret: never commit it, paste it in chat, or put it in a `NEXT_PUBLIC_` variable.

## 3. Put it in the API's local env

Add to `apps/api/.env` (this file is not committed):

```
RESEND_API_KEY=re_xxxxxxxxxxxxxxxx
MAIL_SANDBOX_TO=the-email-you-signed-up-to-resend-with@example.com
```

Leave `MAIL_FROM_DOMAIN` **unset**. With a key and no domain the app runs in sandbox mode: it sends from `onboarding@resend.dev` and redirects every message to `MAIL_SANDBOX_TO`, with the real recipient in the subject, for example `[for player@example.com] Booking confirmed`.

Leave `EMAIL_VERIFICATION_REQUIRED` unset or `false`. Sandbox mail cannot reach real players, so you must not make verification mandatory yet.

Restart the API after changing `.env`.

## 4. Check the key works (optional, one command)

Replace the two values and run it in a terminal. You should receive the email within a minute.

```bash
curl -X POST https://api.resend.com/emails \
  -H "Authorization: Bearer re_xxxxxxxxxxxxxxxx" \
  -H "Content-Type: application/json" \
  -d '{"from":"RallyHub <onboarding@resend.dev>","to":["the-email-you-signed-up-with@example.com"],"subject":"Resend test","html":"<p>It works.</p>"}'
```

A reply with an `id` means success. An error about the recipient means the `to` address is not the one on your Resend account.

## 5. Production (Vercel) later

Add the same variables to the API service on Vercel when you are ready: `RESEND_API_KEY` (use the `rallyhub-prod` key), `MAIL_SANDBOX_TO`. Until you have a domain, production is also sandbox: real players will not receive anything.

## 6. When you buy a domain

1. In Resend, open **Domains**, then **Add Domain**, and enter your domain (a subdomain such as `mail.yourdomain.com` also works and is a good habit).
2. Resend shows DNS records (SPF, DKIM and so on). Add them where you manage DNS. If the domain is on Vercel, add them under the project's domain DNS settings.
3. Click **Verify** in Resend and wait until it shows Verified (minutes, sometimes longer).
4. Set `MAIL_FROM_DOMAIN=yourdomain.com` (the verified domain), remove `MAIL_SANDBOX_TO`, and set `EMAIL_VERIFICATION_REQUIRED=true`.
5. Send a test to a different address than your own to confirm live delivery.

## Limits to know

- Resend's free plan has a monthly send limit and a daily cap, and the numbers change. Check **Billing** or the pricing page before launch sizing.
- Sandbox mode delivers only to the Resend account owner's address.

More detail on the three modes: `docs/EMAIL.md` (added by the email work).
