# Titles, share previews and sitemap: design

## Intent
Venue links should show a proper card when shared, and search engines should find public venue pages. Today the home and venue pages set no title or description.

## Goals and non-goals
- Goal: title, description and preview image on public pages; `sitemap.xml`; `robots.txt`.
- Non-goal: generated preview artwork, structured data, keyword or content work.
- Anti-goal: indexing private, token or account pages.

## Approaches
1. **Next.js built-in metadata, sitemap and robots (chosen).** Uses the venue cover photo. No new dependency.
2. Generate a designed card per venue with `next/og`. Looks better, more work; can be added later.

## Design
- Root layout: default title, title template `%s | RallyHub`, description, default preview image (a static branded image), and `metadataBase` from the site address: `NEXT_PUBLIC_SITE_URL` if set, else Vercel's `VERCEL_PROJECT_PRODUCTION_URL` (currently `rallyhub-two.vercel.app`, and a custom domain once added), else `http://localhost:3000`. The sitemap and robots use the same value. The optional variable is added to `apps/web/.env.example`.
- `/`, `/venues`, `/open-play`: their own title and description. Existing Privacy and Terms titles move to the template without doubling the suffix.
- `/venues/[slug]`: title "<venue> · <city>", description from the venue's description, else "Book a pickleball court at <venue>" plus the hourly rate when set. Preview image is the cover photo only when it is a permanent public URL, else the default. Without public media configured, covers are signed links that expire after 5 minutes. The API must say which kind it returned; the web must not guess from the URL. Canonical URL has no `date` or `resume` parameters. Metadata and page share one venue request.
- `app/sitemap.ts`: public static pages and every venue returned by the public venues endpoint. Inactive venues and tenants are already excluded there. It is generated at runtime without a persistent cache (the API address is not available at build time). The API request has a five-second timeout. If the API fails, return the static pages only so the next request can retry immediately.
- `app/robots.ts`: allow public pages; disallow only `/venue-admin`, `/dashboard`, `/settings`; point to the sitemap. Deployments whose `VERCEL_ENV` is not production disallow everything (previews also build with `NODE_ENV=production`).
- `robots.txt` does not stop indexing, so account and token pages also set `noindex, nofollow`: sign-in, sign-up, forgot and reset password, `/auth/*`, `/bookings*`, `/onboard` and the protected layouts. These are not disallowed in `robots.txt` when a crawler needs to read the tag.
- Open Play invite pages already have `noindex` and no-referrer. `/onboard?invite=` has neither today; add both.
- The public Open Play list stays indexable.

## Testing
Venue metadata with and without description, city, rate and cover; sitemap contents and API failure; robots per environment, noindex on account and token pages, signed versus permanent cover URLs.
