# Titles, Share Previews and Sitemap Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Public pages have titles and share cards, and search engines can find venues.

**Architecture:** Pure builders in `apps/web/lib/site/` produce metadata, sitemap entries and robots rules; route files only call them. The API adds one field so the web never guesses whether a cover URL expires.

**Tech Stack:** Next.js Metadata API, NestJS, `node:test` (web), Jest (api).

**Spec:** `docs/superpowers/specs/2026-12-13-seo-share-previews-design.md`

## Global Constraints

- Branch `feat/storefront-p1` (already exists). One PR for four features: do not push or open a PR. No Claude attribution in commits.
- No new dependencies, no migrations.
- Title template `%s | RallyHub`.
- Site address: `NEXT_PUBLIC_SITE_URL`, else `https://${VERCEL_PROJECT_PRODUCTION_URL}`, else `http://localhost:3000`.
- Robots disallows everything when `VERCEL_ENV` is set and is not `production`.

## Review Focus

- A child page that sets `openGraph` must not lose the default image (Next merges metadata shallowly).
- A venue with a signed (expiring) cover: default image, never the signed URL.
- A venue with no city, description or rate: no dangling "·", "null" or "₱".
- A very long or multi-line venue description: collapsed whitespace, at most 160 characters.
- API down while a crawler asks for the sitemap: static pages with status 200, not an error.

---

### Task 1: API says which cover is permanent

**Files:** `apps/api/src/storage/{storage,r2-storage,fake-storage,unconfigured-storage}.service.ts`, `apps/api/src/public/public.service.ts`, `packages/shared/api/public-venues.d.ts`, existing specs beside them.

**Produces:**
- `StorageService.permanentUrl(key: string): string | null` (R2: the public media URL when public media is configured and the key is a public media key, else null; unconfigured: null).
- `PublicVenueResponse.shareImage: string | null` (detail endpoint only).

- [x] Write failing tests: R2 `permanentUrl` with and without public media and for a private key; `detail()` gives the public URL as `shareImage` when permanent, `null` when the cover is signed or missing; a stored non-`venues/` value is returned only when it starts with `https://`; a storage error gives `null`, not a failure.
- [x] Run `npm run test -w api -- public storage`, expect FAIL.
- [x] Implement, run again, expect PASS. Then `npm run build -w api`.
- [x] Commit `feat(api): expose a permanent share image for public venues`.

### Task 2: Metadata builders and public pages

**Files:**
- Create: `apps/web/lib/site/seo.ts`, `apps/web/lib/site/seo.test.mts`, `apps/web/public/brand/share-default.png` (1200x630, existing logo centred on a plain background)
- Modify: `app/layout.tsx`, `app/(site)/{page,venues/page,open-play/page,privacy/page,terms/page}.tsx`, `app/(site)/venues/[slug]/page.tsx`, `lib/api/public-venues.server.ts`, `apps/web/.env.example`

**Produces:**
- `siteUrl(env: Record<string, string | undefined>): string` (no trailing slash)
- `pageMetadata(input: { title: string; description: string; path: string; image?: string | null }): Metadata` (title, description, canonical, full `openGraph` and `twitter`; default image when `image` is empty)
- `venueMetadata(venue: PublicVenueResponse): Metadata`

- [x] Write failing tests covering `siteUrl` precedence and trailing slash; `pageMetadata` default image and canonical; `venueMetadata`: title `<name> · <city>` (name only without city), description from the venue else `Book a pickleball court at <name>` plus ` from ₱<rate>/hour` when a rate exists, whitespace collapsed and cut to 160, image is `shareImage` and never `coverImage`, canonical `/venues/<slug>` with no query.
- [x] Run `npm run test -w web`, expect FAIL; implement; expect PASS.
- [x] Wire: root layout sets `metadataBase`, default title, template and default description; each public page exports metadata from `pageMetadata` (Privacy and Terms drop their own `· RallyHub` suffix); the venue page exports `generateMetadata`, and `loadPublicVenue` is wrapped in React `cache` so page and metadata share one request.
- [x] Commit `feat(web): titles and share previews for public pages`.

### Task 3: Sitemap, robots and noindex

**Files:**
- Modify: `lib/site/seo.ts` and its test
- Create: `app/sitemap.ts`, `app/robots.ts`
- Modify: `app/(site)/{sign-in,sign-up,onboard}/page.tsx`, `app/(site)/auth/*/page.tsx`, `app/(site)/bookings/{page,confirmed/page}.tsx`, `app/(protected)/layout.tsx`

**Produces:**
- `sitemapEntries(base: string, slugs: readonly string[]): MetadataRoute.Sitemap`
- `robotsRules(env: Record<string, string | undefined>): MetadataRoute.Robots`

- [x] Write failing tests: entries are `/`, `/venues`, `/open-play`, `/privacy`, `/terms` plus `/venues/<slug>`; robots production allows `/`, disallows exactly `/venue-admin`, `/dashboard`, `/settings`, and lists `<base>/sitemap.xml`; `VERCEL_ENV=preview` disallows `/`; `VERCEL_ENV` unset behaves as production.
- [x] Run, expect FAIL; implement; expect PASS.
- [x] `sitemap.ts`: `dynamic = "force-dynamic"`, `serverApiClient.get("/v1/public/venues")` with a 5s timeout, static entries only on any failure.
- [x] Add `robots: { index: false, follow: false }` to the listed pages and layout; onboard also gets `referrer: "no-referrer"`. The forgot-password pages do not exist yet and are handled in that plan.
- [x] Commit `feat(web): sitemap, robots and noindex rules`.

### Task 4: Verify

- [x] Run `npm run test -w web && npm run typecheck -w web && npm run lint -w web && npm run build -w web && npm run test -w api && npm run build -w api`, all exit 0.
- [x] If the app can run: check `/sitemap.xml`, `/robots.txt`, and the `<head>` of `/`, a venue page and `/sign-in`. Report anything that could not be run.
- [x] Commit the spec and this plan: `docs: plan sharing and search`.

## Execution results

- API public/storage and web metadata/crawler-rule tests were written first and failed before implementation. Final web suite: 275 tests passed.
- Web typecheck, lint and production build passed. Full API suite: 959 passed, 576 skipped (44 suites require TEST_DATABASE_URL, which is unset). No database migrations were run.
- API build substitution: used `npm exec -w api -- nest build` against the existing generated client. The package's `npm run build -w api` also invokes Prisma generation, which was not authorized. The Nest compiler passed.
- The plan's exact robots list is authoritative: only the three workspace prefixes are disallowed. The spec was corrected to match; account/token pages use noindex so crawlers can read the tag. The sitemap is dynamic with no persistent cache, matching its runtime/failure behavior.
- Served-page checks passed on a temporary production server: robots.txt; sitemap with six real venues from the configured API; home and directory titles/default share images; venue metadata with a permanent cover and a canonical without date/resume; sign-in noindex; onboarding noindex and no-referrer.
- A second temporary server with an unreachable API returned HTTP 200 and exactly the five static sitemap URLs, with `Cache-Control: public, max-age=0, must-revalidate`. Both temporary servers were stopped.
- Targeted API lint identified unused parameters in the null-returning storage implementations; these were removed and the relevant checks repeated.
- No dependencies installed, no push or PR. Unrelated documents and the pre-existing next-env.d.ts change were left outside the commits.
