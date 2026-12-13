# Home Day Picker Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** The day chosen on the home page is still selected when the player books at a venue.

**Architecture:** The day travels as `?date=YYYY-MM-DD` from the hero, through `/venues`, to `/venues/[slug]`. The URL rules live in one pure module, `lib/booking/day-link.ts`, so they can be tested; components only call it. Web only, no API change.

**Tech Stack:** Next.js App Router, React 19, `node:test` (`apps/web`, pure `lib/**/*.test.mts` only).

**Spec:** `docs/superpowers/specs/2026-12-13-home-day-picker-design.md`

## Global Constraints

- `date` is added for every chip, including Today, and is the viewer's local calendar date (calendar-day arithmetic, never `+24h` blocks).
- `/venues` must not filter or rank venues by the date. Its availability text keeps saying "today".
- `/venues/[slug]?date=` opens venue details; only `resume=1` jumps into booking.
- An invalid, past or beyond-horizon date falls back to the venue's today.
- No new dependencies.
- Branch `feat/storefront-p1` off `main`, shared by all four storefront features and shipped as one PR. Commits carry no Claude attribution lines.

## Review Focus

- A repeated parameter (`?date=a&date=b`, which Next passes as an array): treated as no date, no crash.
- A day chip that crosses a month or year end: the next calendar date, not an invalid one.
- A well-formed but impossible date (`2026-02-30`): ignored.
- A venue whose booking horizon is shorter than the chosen day: opens on today.
- A search containing `&` or `#`: stays one search term and does not corrupt `date`.

---

### Task 1: Day link rules

**Files:**
- Create: `apps/web/lib/booking/day-link.ts`
- Test: `apps/web/lib/booking/day-link.test.mts`

**Interfaces:**
- Produces:
  - `localDateIso(now: Date, offsetDays: number): string`
  - `parseDayParam(value: unknown): string | undefined`
  - `venueListHref(query: string, date: string): string`
  - `venueHref(slug: string, date?: string): string`
  - `bookableDate(requested: string | undefined, today: string, lastBookable: string): string`

- [ ] **Step 1: Create the branch**

Run: `git switch -c feat/storefront-p1`

- [ ] **Step 2: Write the failing tests**

```ts
import assert from "node:assert/strict"
import test from "node:test"

import {
  bookableDate,
  localDateIso,
  parseDayParam,
  venueHref,
  venueListHref,
} from "./day-link.ts"

test("localDateIso counts calendar days in the viewer's zone", () => {
  // Local-time constructor, so the assertion holds in any test zone.
  const late = new Date(2026, 11, 31, 23, 30)
  assert.equal(localDateIso(late, 0), "2026-12-31")
  assert.equal(localDateIso(late, 1), "2027-01-01")
  assert.equal(localDateIso(new Date(2026, 1, 28, 0, 15), 1), "2026-03-01")
  assert.equal(late.getDate(), 31, "input is not mutated")
})

test("parseDayParam accepts only one real YYYY-MM-DD", () => {
  assert.equal(parseDayParam("2026-12-14"), "2026-12-14")
  for (const bad of [
    undefined,
    null,
    "",
    "tomorrow",
    "2026-2-3",
    "2026-02-30",
    "2026-13-01",
    "2026-12-14T00:00:00Z",
    ["2026-12-14", "2026-12-15"],
  ])
    assert.equal(parseDayParam(bad), undefined, String(bad))
})

test("venueListHref keeps the query and date separate", () => {
  assert.equal(venueListHref("", "2026-12-14"), "/venues?date=2026-12-14")
  assert.equal(venueListHref("  ", "2026-12-14"), "/venues?date=2026-12-14")
  const url = new URL(venueListHref(" A&B #1 ", "2026-12-14"), "http://x")
  assert.equal(url.searchParams.get("q"), "A&B #1")
  assert.equal(url.searchParams.get("date"), "2026-12-14")
})

test("venueHref adds the date only when there is one", () => {
  assert.equal(venueHref("club"), "/venues/club")
  assert.equal(venueHref("club", "2026-12-14"), "/venues/club?date=2026-12-14")
})

test("bookableDate falls back to today outside the range", () => {
  const range = ["2026-12-13", "2026-12-14"] as const
  assert.equal(bookableDate("2026-12-14", ...range), "2026-12-14")
  assert.equal(bookableDate("2026-12-12", ...range), "2026-12-13")
  assert.equal(bookableDate("2026-12-16", ...range), "2026-12-13")
  assert.equal(bookableDate(undefined, ...range), "2026-12-13")
})
```

- [ ] **Step 3: Run the tests to verify they fail**

Run: `npm run test -w web`
Expected: FAIL, `Cannot find module .../day-link.ts`

- [ ] **Step 4: Implement the five functions in `apps/web/lib/booking/day-link.ts`**

`localDateIso` reads `getFullYear`/`getMonth`/`getDate` after `setDate` on a copy. `parseDayParam` uses `z.iso.date()`, as `pending-selection.ts` does. Build query strings with `URLSearchParams`, parameter order `q` then `date`. Relative imports need the `.ts` extension, as elsewhere in `lib/booking`.

- [ ] **Step 5: Run the tests to verify they pass**

Run: `npm run test -w web`
Expected: PASS, no failures

- [ ] **Step 6: Commit**

```bash
git add apps/web/lib/booking/day-link.ts apps/web/lib/booking/day-link.test.mts docs/superpowers/specs/2026-12-13-home-day-picker-design.md docs/superpowers/plans/2026-12-13-home-day-picker.md
git commit -m "feat(web): add day link rules for the booking date"
```

### Task 2: Carry the date from home to booking

**Files:**
- Modify: `apps/web/components/site/home/hero.tsx` (`onSubmit`)
- Modify: `apps/web/components/site/venues/marketplace-page.tsx` (`navigate`, card render)
- Modify: `apps/web/components/site/venues/venue-grid-card.tsx`
- Modify: `apps/web/app/(site)/venues/[slug]/page.tsx`
- Modify: `apps/web/components/site/venue/venue-page.tsx` (`VenuePage` key, `mode` initial state)
- Modify: `apps/web/hooks/booking/use-venue-selection.ts:33-37`

**Interfaces:**
- Consumes: every function from Task 1.
- Produces: `VenueGridCard({ venue, date }: { venue: PublicVenueListItem; date?: string })`

- [ ] **Step 1: Send the date from the hero**

`onSubmit` pushes `venueListHref(query, localDateIso(new Date(), selectedDay))`.

- [ ] **Step 2: Keep it on `/venues`**

In `MarketplacePage`, read `const date = parseDayParam(searchParams.get("date"))`. `navigate` sets `date` on the params when present, so search, area, pagination and "Clear filters" all keep it. Pass `date` to each `VenueGridCard`.

- [ ] **Step 3: Link the card with it**

`VenueGridCard` uses `venueHref(venue.slug, date)`. Its other users pass no `date` and are unchanged.

- [ ] **Step 4: Open details, not booking**

- `page.tsx`: pass `initialDate={parseDayParam(date)}`.
- `venue-page.tsx`: initial `mode` is `"booking"` only when `resume && venue.bookingReady`. Update the comment above it.
- `venue-page.tsx`: key `VenueContent` by venue id, `initialDate` and `resume`, so a new URL on the same venue resets day and mode. In-flow day picking does not change the URL, so it is not reset.

- [ ] **Step 5: Use the tested fallback**

The `dateIso` initial state in `use-venue-selection.ts` becomes `bookableDate(initialDate, today, lastBookable)`.

- [ ] **Step 6: Verify**

Run: `npm run test -w web && npm run typecheck -w web && npm run lint -w web && npm run build -w web`
Expected: all exit 0

- [ ] **Step 7: Check in the browser** (`npm run dev`, a bookable local venue)

1. Home, pick Tomorrow, "Find courts": URL has `date=<tomorrow>`.
2. Search, change area, then open a venue: details page shows, URL still has the date.
3. "Book a court": tomorrow is selected.
4. Back, then forward: tomorrow is still selected.
5. `/venues/<slug>?date=2020-01-01`: today is selected.
6. Signed out, pick times, reserve, sign in: returns to the booking flow with the times restored.

Report any step that could not be run.

- [ ] **Step 8: Commit**

```bash
git add apps/web
git commit -m "feat(web): carry the home page day through to booking"
```
