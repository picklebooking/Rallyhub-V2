# Cloudflare R2 setup (QR codes and payment receipts)

RallyHub stores two kinds of files in Cloudflare R2: each venue's payment QR image and the receipt screenshots players upload. The API hands the browser short-lived upload and download links, so the bucket stays **private**. This is a one-time setup of about 10 minutes.

You only need this for real uploads. In local development the API uses a built-in fake storage, so you can skip this until you deploy or want to test with real R2.

> Dashboard labels change now and then. If a name below doesn't match, look for the closest one.

## 1. Create a Cloudflare account and enable R2

1. Go to <https://dash.cloudflare.com> and sign up or sign in.
2. In the left sidebar open **Storage & databases** then **R2 object storage** (older dashboards just say **R2**).
3. Click the button to enable/subscribe to R2. Cloudflare asks for a payment method. R2 has a free monthly allowance (about 10 GB of storage and a generous number of reads/writes, with no egress fees). A beta with small images stays well inside it. Check Cloudflare's R2 pricing page for the current numbers.

## 2. Create the bucket

1. **Create bucket**.
2. Name: `rallyhub-uploads` (any name works, but use the same one in step 5).
3. Location: Automatic is fine. Storage class: Standard.
4. Leave public access **off**. Do not enable the `r2.dev` public URL and do not attach a custom domain to this bucket. It holds payment QR codes and receipts, which are only ever served through signed links. Venue photos use a separate public bucket (step 5b).

## 3. Find your Account ID

On the R2 overview page, look in the right-hand panel (**Account details**) for **Account ID**. Copy it. The S3 endpoint is `https://<ACCOUNT_ID>.r2.cloudflarestorage.com`.

## 4. Create an API token scoped to the bucket

1. On the R2 overview page, open **API** then **Manage API tokens** (or **Account details**, **API Tokens**, **Manage**).
2. **Create API token**.
3. Permissions: **Object Read & Write**.
4. Specify bucket: choose **`rallyhub-uploads`** only (not all buckets).
5. TTL: leave as forever (or set a reminder to rotate).
6. **Create API Token**. Cloudflare now shows an **Access Key ID** and a **Secret Access Key**. **The secret is shown only once. Copy both now.** (Ignore the plain "Token value", the app does not use it.)

## 5. Add a CORS rule so browsers can upload

Browsers upload directly to R2, which requires a CORS rule on the bucket.

1. Open the bucket, then **Settings**, then **CORS Policy**, then **Add CORS policy**.
2. Paste this, replacing the production origin with yours if it differs:

```json
[
  {
    "AllowedOrigins": [
      "http://localhost:3000",
      "https://rallyhub-two.vercel.app"
    ],
    "AllowedMethods": ["PUT"],
    "AllowedHeaders": ["*"],
    "ExposeHeaders": [],
    "MaxAgeSeconds": 3600
  }
]
```

Only `PUT` is needed: downloads happen through signed links opened in a new tab or image tag, not by script. Add any preview-deployment origins you want to test from.

## 5b. Optional: a public bucket for venue photos

Venue cover photos and logos must load for anyone, at any time. A signed link expires after 5 minutes and changes on every request, so the browser can never cache it and an old page shows broken images. Venue photos therefore go in a second, **public** bucket, and the API hands out permanent links to it. Never make the private bucket public: it holds receipts.

1. Create a second bucket, for example `rallyhub-public`.
2. Open it, then **Settings**, then **Custom Domains**, and connect a domain you control (for example `media.yourdomain.com`). Use this instead of the `r2.dev` URL, which is rate-limited and meant for testing. For a quick test only, **Public Development URL** works too.
3. Add the same CORS rule from step 5 to this bucket (browsers upload to it directly).
4. Edit your API token (step 4) so it can read and write this bucket too, or create one token scoped to both buckets.
5. Set `R2_PUBLIC_BUCKET` and `R2_PUBLIC_BASE_URL` (next step).

Only objects under `venues/` go to this bucket. Without these two variables the API keeps using signed links for venue photos, which works but expires after 5 minutes.

## 6. Add the environment variables

**Local** (`apps/api/.env`, never commit this file):

```
R2_ENABLED=true
R2_ACCOUNT_ID=<from step 3>
R2_ACCESS_KEY_ID=<from step 4>
R2_SECRET_ACCESS_KEY=<from step 4>
R2_BUCKET=rallyhub-uploads
# Optional, set together (step 5b). The base URL is your public bucket's custom domain, no trailing slash.
R2_PUBLIC_BUCKET=rallyhub-public
R2_PUBLIC_BASE_URL=https://media.yourdomain.com
CRON_SECRET=<a long random string, e.g. output of: openssl rand -hex 32>
```

**Vercel** (Project, **Settings**, **Environment Variables**): add the same variables (and the two optional public ones) for the `api` service, for **Production** and **Preview**, then redeploy. Without `R2_ENABLED=true` in production, the upload and receipt endpoints deliberately respond "Uploads are not configured" instead of faking storage.

## 7. Check that it works

1. Start the API and web app.
2. As a venue admin, upload a payment QR on the venue admin screen. It should appear in the preview.
3. In the Cloudflare dashboard, open the bucket. You should see an object under `qr/<venueId>/`.
4. As a player, make a reservation, tap "I've paid", and attach a receipt screenshot. As the venue admin, open it with "View receipt". The object appears under `receipts/<venueId>/<reservationId>/`.

## Troubleshooting

| Symptom | Likely cause |
|---|---|
| Browser console shows a CORS error on upload | The page's origin isn't in `AllowedOrigins`, or the CORS rule wasn't saved. Origins must match exactly (scheme, host, port, no trailing slash). |
| Upload fails with `SignatureDoesNotMatch` | The file's type or size differs from what was declared when the link was created. Only JPEG, PNG and WebP up to 5 MB are accepted. |
| `403` or `AccessDenied` from the API logs | The token isn't scoped to this bucket, lacks Object Read & Write, or `R2_BUCKET` / `R2_ACCOUNT_ID` is wrong. |
| API returns "Uploads are not configured" | `R2_ENABLED` is not `true` in that environment. |
| A link works once then fails later | Links expire after 5 minutes. Request a fresh one. |

## Safety notes

- Never commit the secret key or paste it into chat. If it leaks, delete the token in the dashboard and create a new one (step 4), then update the env vars.
- Receipts contain banking details. Keep the bucket private. Only the booker and the venue's staff get download links.
- Rotate the token if a teammate who had it leaves.
