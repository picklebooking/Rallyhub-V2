# Court Blue Public Site Redesign Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Rebuild RallyHub's public pages (landing, auth, venues, venue booking, booking confirmed) so they match the approved Court Blue mockups pixel for pixel in font, colour, spacing and layout, at 1440 px and 390 px.

**Architecture:** The public routes move into an `app/(site)/` route group whose layout wraps them in a `.site-theme` scope. That scope remaps the shadcn tokens to Court Blue and switches `font-heading` to Bricolage Grotesque, so the protected dashboard keeps its current lime theme untouched. New UI lives in `apps/web/components/site/**`, built from `@workspace/ui` primitives styled only with theme tokens. Booking-grid and filter logic lives in plain TypeScript modules under `apps/web/lib/` with Node tests.

**Tech Stack:** Next.js 16 App Router, Tailwind v4 (`@theme inline`), shadcn `@workspace/ui`, `next/font/google`, React Hook Form + Zod, better-auth client, Node 22 `node --test --experimental-strip-types`.

**Spec:** `docs/design/court-blue/README.md` and the 12 `.dc.html` boards next to it. Open each board in a browser beside the page you are building.

## Global Constraints

- Reference images: `docs/design/court-blue/screens/<Board>.png`, rendered at board size (1440 or 390 wide, full height). Raw `.dc.html` files do not render correctly on their own, so use them only to read exact values, and the PNGs to see the result. To screenshot your page, run `npm run dev -w web` and then `/Users/jpatrickzxc/Documents/coding/rallyhubv2/.superpowers/sdd/2026-11-08-court-blue-redesign/shot.sh http://localhost:3000/<route> <width> <height> <out.png>`. Read both images and compare them.
- The mockup is the source of truth for every px value (font size, weight, letter-spacing, line-height, padding, gap, radius, shadow). Read it from the board's inline styles; use Tailwind arbitrary values (`text-[52px]`, `rounded-[28px]`, `tracking-[-1.5px]`) when no scale step matches exactly.
- Colours come only from the tokens in Task 1. No hex, `rgb()`, or Tailwind palette colours (`bg-blue-600`, `text-slate-500`) in `components/site/**`. Opacity modifiers on tokens are fine (`bg-hero-foreground/15`). Enforced by the Task 1 guard test.
- Fonts: headings `Bricolage Grotesque` weights 500, 700 and 800 (`font-heading`). Body `Plus Jakarta Sans` weights 400, 500, 600, 700 and 800 (`font-sans`, already loaded).
- Copy is verbatim from the boards, including the strings inside each board's `renderVals()` script.
- Never ship a bracketed placeholder (`[PRICE]`, `[REF]`, `[CODE]`, `[POLICY]`, `[OPEN]`, `[PAYMENT METHOD]`). Use the matching value from the existing component data the task names, or omit that element. Do not invent prices, hours, phone numbers or policies.
- No split pay, no bill splitting, no per-player payment UI. No Morning/Afternoon/Evening switch on booking.
- Desktop boards are 1440 wide; phone boards are 390 wide. One responsive component per section, not separate mobile components, unless a task says otherwise. Breakpoint between the two layouts is `md` (768 px).
- Touch targets ≥ 44 px, visible focus ring (`ring` token) on every interactive element, `aria-pressed` on toggles.
- Light and dark: every token has a `.dark` value (Task 1). The public site has no dark toggle today; check dark mode by adding `class="dark"` to `<html>` in devtools.
- Pure logic modules under `apps/web/lib/**` must not import `@/…` aliases or React (Node runs them directly in tests). Tests import with the `.ts` extension, like `lib/auth/google-oauth.test.mts`.
- Use existing `@workspace/ui` components. If one is missing, check the shadcn MCP and ask the user before running `npx shadcn@latest add`. Never run `npm install`.
- No Claude attribution lines in commits or PRs in this repo.
- Gates per task: `npm run test -w web`, `npm run typecheck -w web`, `npm run lint -w web`. Final task also runs `npm run build -w web`.
- Impeccable is the repo's UI skill. Before any UI edit, read `/Users/jpatrickzxc/.claude/plugins/cache/impeccable/impeccable/4.8.0/skills/impeccable/reference/craft-floor.md` and `apps/web/PRODUCT.md`. Impeccable's own rule applies: the brief wins, and these mockups are a pinned brief. Where its taste and the mockup disagree, follow the mockup; where the mockup is silent (focus, hover, empty or loading states, motion), follow craft-floor.
- Sample content (venues, sessions, testimonial, prices) is placeholder, per PRODUCT.md "No invented proof". Keep all of it in `apps/web/lib/venues/sample-venues.ts` and `apps/web/lib/site/sample-content.ts`, each with a top comment saying it is placeholder to be replaced by real data. Components never hard-code it inline.

## Review Focus

1. **Theme leaking into the dashboard.** `/dashboard` must look exactly as before (lime primary, Outfit headings). Pinned by `site-tokens.test.mts` asserting `:root --primary` stays `#D7F205` (Task 1) and a QA screenshot of `/dashboard` (Task 14).
2. **Late-night and early-morning "today".** At 23:xx only the 11 PM row is visible. Between midnight and 6 AM, every row is upcoming and nothing is hidden as past. Pinned by `buildRows` tests in Task 9.
3. **Changing the date with slots selected.** The selection and the "show earlier hours" toggle must reset, not carry a 7 PM Court 2 pick onto another day. Pinned by the `pickDay` test in Task 9.
4. **A confirmation URL with missing or garbled params** (shared link, refresh, hand-edited) must show a "booking not found" state, not crash or render `undefined`. Pinned by `parseBookingConfirmation` tests in Task 12.
5. **Long venue names and narrow phones.** A 40-character venue name at 390 px must wrap without horizontal page scroll in cards, hero and sticky bars. Pinned by the QA step in Task 14, which adds a temporary long-named venue.

---

## File Structure

```
apps/web/app/(site)/layout.tsx                # .site-theme wrapper for public routes
apps/web/app/(site)/page.tsx                  # moved from app/page.tsx
apps/web/app/(site)/sign-in/page.tsx          # moved
apps/web/app/(site)/sign-up/page.tsx          # moved
apps/web/app/(site)/venues/page.tsx           # moved
apps/web/app/(site)/venues/[slug]/page.tsx    # moved
apps/web/app/(site)/open-play/...             # moved (page + join/[token])
apps/web/app/(site)/bookings/confirmed/page.tsx  # new

apps/web/components/site/shell/      logo.tsx, site-header.tsx, site-footer.tsx, court-art.tsx, pill-link.tsx
apps/web/components/site/home/       home-page.tsx + one file per section
apps/web/components/site/auth/       sign-in-page.tsx, sign-up-page.tsx, auth-brand-panel.tsx
apps/web/components/site/venues/     marketplace-page.tsx, venue-grid-card.tsx, filter-panel.tsx, map-view.tsx
apps/web/components/site/venue/      venue-page.tsx, venue-hero.tsx, availability-grid.tsx, date-rail.tsx, selection-bar.tsx, venue-open-play.tsx, venue-about.tsx
apps/web/components/site/booking/    booking-confirmed-page.tsx

apps/web/lib/theme/site-tokens.test.mts          # token values + no-hex guard
apps/web/lib/venues/filter-venues.ts (+ .test.mts)
apps/web/lib/venues/sample-venues.ts             # existing mock data moved here, no new numbers
apps/web/lib/booking/availability-grid.ts (+ .test.mts)
apps/web/lib/booking/confirmation.ts (+ .test.mts)
```

The old `components/home`, `components/venues`, `components/venue-detail` and `components/auth/auth-page.tsx` and `auth-brand-panel.tsx` are deleted by the tasks that replace them. Keep `components/auth/auth-form.tsx` logic: Task 6 restyles it in place. Keep `account-menu.tsx`.

---

### Task 1: Site theme: tokens, fonts, route group, test harness

**Files:**
- Modify: `packages/ui/src/styles/globals.css`: add the `.site-theme` blocks and `@theme inline` colour entries.
- Modify: `apps/web/app/layout.tsx`: load Bricolage Grotesque.
- Create: `apps/web/app/(site)/layout.tsx`; move the public routes listed above into `(site)` (URLs unchanged).
- Modify: `apps/web/package.json`: add `"test": "node --experimental-strip-types --test \"lib/**/*.test.mts\""`.
- Test: `apps/web/lib/theme/site-tokens.test.mts`

**Interfaces:**
- Produces: the `.site-theme` class, and these Tailwind colour utilities (`bg-*`, `text-*`, `border-*`): `hero`, `hero-foreground`, `hero-muted`, `blue-soft`, `blue-soft-foreground`, `coral`, `coral-foreground`, `coral-soft`, `coral-soft-foreground`, `coral-border`, `ball`, `ball-foreground`, `success`, `success-soft`, `success-soft-foreground`, `ink`, `ink-foreground`, `ink-band`, `surface-soft`, `line-soft`, `faint-foreground`, `disabled-foreground`, `closed`, `closed-border`, `court-1` … `court-5`; plus the remapped shadcn tokens. Font variable `--font-display`.

Token values (light = copied from the boards; dark = new, proposed here):

| Token | Light | Dark |
|---|---|---|
| `--background` | `#FFFFFF` | `#0D1124` |
| `--foreground` | `#121833` | `#EEF0FA` |
| `--card` / `--popover` | `#FFFFFF` | `#161B33` |
| `--card-foreground` / `--popover-foreground` | `#121833` | `#EEF0FA` |
| `--primary` | `#2346E8` | `#3D5CF5` |
| `--primary-foreground` | `#FFFFFF` | `#FFFFFF` |
| `--secondary` | `#EEF2FF` | `#1B2550` |
| `--secondary-foreground` | `#1F3FBF` | `#B7C4FF` |
| `--muted` | `#F5F6FB` | `#1B2140` |
| `--muted-foreground` | `#525A75` | `#A6ADC8` |
| `--accent` | `#F5F6FB` | `#1B2140` |
| `--accent-foreground` | `#121833` | `#EEF0FA` |
| `--border` | `#E3E6F0` | `#2A3152` |
| `--input` | `#D5DAE8` | `#343C60` |
| `--ring` | `#2346E8` | `#7B93FF` |
| `--hero` | `#2346E8` | `#1E3BC4` |
| `--hero-foreground` | `#FFFFFF` | `#FFFFFF` |
| `--hero-muted` | `#D3DBFF` | `#D3DBFF` |
| `--blue-soft` | `#EEF2FF` | `#1B2550` |
| `--blue-soft-foreground` | `#1F3FBF` | `#B7C4FF` |
| `--coral` | `#FF7A4D` | `#FF7A4D` |
| `--coral-foreground` | `#1E0A02` | `#1E0A02` |
| `--coral-soft` | `#FFF1EC` | `#3A1E14` |
| `--coral-soft-foreground` | `#A33C12` | `#FFB8A0` |
| `--coral-border` | `#FFB8A0` | `#7A3A22` |
| `--ball` | `#D7F205` | `#D7F205` |
| `--ball-foreground` | `#141600` | `#141600` |
| `--success` | `#1F9D63` | `#3FCB8A` |
| `--success-soft` | `#E6F6EC` | `#10301F` |
| `--success-soft-foreground` | `#136B42` | `#7CE0B0` |
| `--ink` | `#121833` | `#EEF0FA` |
| `--ink-foreground` | `#FFFFFF` | `#121833` |
| `--ink-band` | `#121833` | `#070A18` |
| `--surface-soft` | `#F5F6FB` | `#131830` |
| `--line-soft` | `#EEF0F5` | `#222844` |
| `--faint-foreground` | `#6A7290` | `#8A91A8` |
| `--disabled-foreground` | `#8A91A8` | `#5F6788` |
| `--closed` | `#B4231F` | `#F28B87` |
| `--closed-border` | `#F0B4B2` | `#6B2A28` |
| `--court-1` … `--court-5` | `#2D5DA8` `#1F6B4E` `#C2502A` `#5B3FA0` `#0F766E` | same |

`ink-band` is the dark footer and dark section backgrounds; `ink` is the dark pill button (it inverts in dark mode).

- [ ] **Step 1: Copy reference.** Confirm `docs/design/court-blue/` holds the 12 boards and `README.md`. These were added during planning; commit them with this task.

- [ ] **Step 2: Write the failing test** `apps/web/lib/theme/site-tokens.test.mts`, using `node:test` + `node:assert/strict`, reading files with `fs` relative to `import.meta.dirname`:
  - `site theme light tokens match the mockups`: parse the `.site-theme { … }` block of `packages/ui/src/styles/globals.css` and assert every Light value in the table above (case-insensitive).
  - `site theme dark tokens are all defined`: parse `.dark .site-theme { … }` and assert the same set of property names exists.
  - `site theme points headings at Bricolage`: `.site-theme` contains `--font-heading: var(--font-display)`.
  - `dashboard theme is unchanged`: the `:root { … }` block still has `--primary: #D7F205` and `--background: #F4F5F2`.
  - `site components use tokens, not raw colours`: walk `apps/web/components/site/**/*.tsx` and fail on any match of `/#[0-9a-fA-F]{3,8}\b|rgba?\(|\b(bg|text|border|from|to|via|ring|fill|stroke)-(slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose|white|black)\b/`, printing file and line. It passes while the folder is empty.

- [ ] **Step 3: Run it to verify it fails**

  Run: `npm run test -w web`
  Expected: FAIL on the light-token, dark-token and font assertions.

- [ ] **Step 4: Implement**
  - In `globals.css`, add `.site-theme { … }` and `.dark .site-theme { … }` with the table values. In `.site-theme`, also set `--font-heading: var(--font-display);` and `background: var(--background); color: var(--foreground);`. Add `--color-<name>: var(--<name>);` to `@theme inline` for every new token. Leave `:root` and `.dark` untouched.
  - In `app/layout.tsx`, add `Bricolage_Grotesque({ subsets: ["latin"], variable: "--font-display", weight: ["500", "700", "800"] })` and its `.variable` to the `<html>` class list.
  - `app/(site)/layout.tsx`: `export default function SiteLayout({ children })` renders `<div className="site-theme min-h-svh font-sans">{children}</div>`.
  - Move the public route folders into `app/(site)/` with `git mv`.

- [ ] **Step 5: Verify**

  Run: `npm run test -w web && npm run typecheck -w web && npm run lint -w web`
  Expected: PASS. Then run `npm run dev -w web`. `/` renders with the existing components, now with blue primary and Bricolage headings, and `/dashboard` looks unchanged.

- [ ] **Step 6: Commit**

  ```bash
  git add docs/design/court-blue packages/ui/src/styles/globals.css apps/web/app apps/web/package.json apps/web/lib/theme
  git commit -m "feat(web): add Court Blue site theme scope and route group"
  ```

---

### Task 2: Site shell: logo, header, footer, court art, pill links

**Files:**
- Create: `apps/web/components/site/shell/logo.tsx`, `pill-link.tsx`, `court-art.tsx`, `site-header.tsx`, `site-footer.tsx`
- Modify: `apps/web/components/home/home-page.tsx`: swap in `SiteHeader` and `SiteFooter` so the shell is visible before Task 3.
- Create: `apps/web/lib/venues/sample-venues.ts`: copy the `VENUES` array from `components/venues/venue-directory.tsx` (leave the original in place; Task 7 deletes it) and export `SAMPLE_VENUES` and `type SampleVenue`. Add a `tone: 1|2|3|4|5` field (for `CourtArt`) assigned in array order. Add no new prices or stats. Add a top comment saying this is placeholder data.
- Create: `apps/web/lib/site/sample-content.ts`: `SAMPLE_CONTENT` with the lander's sample lists copied verbatim from `Main.dc.html`'s script: `phoneSlots`, `tonight`, `ticker`, `features`, `sessions` and the testimonial. Store data only, no style strings. Add a top comment saying this is placeholder data.

**Interfaces:**
- Consumes: Task 1 tokens.
- Produces:
  - `RallyHubLogo({ size?: number, withWordmark?: boolean })`: the ball mark from the boards (circle in `ball` with `ball-foreground` stroke and 4 dots) + "RallyHub" in `font-heading` 800.
  - `PillLink({ href, tone: "primary" | "ink" | "coral" | "outline" | "white" | "ghost-on-hero", size?: "md" | "lg", children, className? })`: a `next/link` styled as the boards' pill buttons (`rounded-full`, font 700). Sizes: md = 14 px text, 44 px min height; lg = 16 px, 54 px.
  - `CourtArt({ tone: 1 | 2 | 3 | 4 | 5, variant?: "tilted" | "flat", className? })`: the drawn court tile (white lines, centre line plus two kitchen lines; `tilted` uses the `perspective(…) rotateX(…)` from the venue cards).
  - `SiteHeader({ variant?: "default" | "compact" })`: desktop nav per `Main.dc.html` lines 25–41 (logo; Courts, Open Play, Venues, For facilities; Sign in; Book a court). Under `md`, it shows the logo plus a menu button opening `@workspace/ui` `Sheet` with the same links (per `MobileLander.dc.html`). The links point to `/venues`, `/open-play`, `/venues`, `/sign-up`, `/sign-in` and `/venues`. Signed-in users see `AccountMenu` instead of Sign in.
  - `SiteFooter()`: the dark footer from `Main.dc.html` lines 286–295 on `bg-ink-band`.
  - `SAMPLE_VENUES: SampleVenue[]`, `type SampleVenue` (existing fields + `tone`), `SAMPLE_CONTENT`. Used by Tasks 3–5, 7, 8, 10 and 12.

- [ ] **Step 1: Implement the five components** to the line ranges above, plus the announcement bar from `Main.dc.html` line 22 as an optional `announcement` prop on `SiteHeader` (string + href).
- [ ] **Step 2: Verify** with `npm run test -w web && npm run typecheck -w web && npm run lint -w web`. The no-hex guard now scans real files and must pass. Compare the header and footer at 1440 and 390 against `Main.dc.html` and `MobileLander.dc.html` side by side.
- [ ] **Step 3: Commit:** `feat(web): add Court Blue site shell components`

---

### Task 3: Lander A: hero, ticker, feature cards

**Files:**
- Create: `apps/web/components/site/home/home-page.tsx`, `hero.tsx`, `ticker.tsx`, `features.tsx`
- Modify: `apps/web/app/(site)/page.tsx` to render the new `HomePage`

**Interfaces:**
- Consumes: `SiteHeader`, `PillLink`, `CourtArt`, `RallyHubLogo`.
- Produces: `HomePage()`, which later tasks extend by appending sections.

- [ ] **Step 1: Hero** (`Main.dc.html` lines 43–140, `split` branch only; phone version `MobileLander.dc.html` lines 34–58):
  - Blue `hero` band with the headline, search form and 4 quick tiles ("Book a court", "Open Play", "Venues", "Open tonight", with the board's SVG icon paths).
  - The phone mockup with "Baseline Club / Apex Racquet" slot chips. Available chips use `ball`; taken chips use `line-soft` with `disabled-foreground` and a strikethrough.
  - The floating cards, including "Open Play · 7:30 PM / 2 spots left" and the avatars. Avatar fills use the court tokens, not the board's pastel hexes.
  - The search input submits to `/venues?q=<text>`. The quick tiles link to `/venues`, `/open-play`, `/venues` and `/venues?when=tonight`.
- [ ] **Step 2: Ticker** (lines 141–147): an infinite marquee of the 6 `ticker` strings. Pause it under `prefers-reduced-motion`.
- [ ] **Step 3: Feature cards** (lines 148–165; the phone version is a horizontal snap rail per `MobileLander.dc.html` lines 64–78): the 4 `features` entries verbatim, each card a link (`/venues`, `/open-play`, `#how-it-works`, `/venues`).
- [ ] **Step 4: Verify** gates plus a side-by-side at 1440 and 390 against the boards.
- [ ] **Step 5: Commit:** `feat(web): Lander A hero, ticker and features`

---

### Task 4: Lander A: Open Play tonight, venues, how it works

**Files:**
- Create: `apps/web/components/site/home/open-play-tonight.tsx`, `venues-rail.tsx`, `how-it-works.tsx`
**Interfaces:**
- Consumes: `SAMPLE_VENUES`, `type SampleVenue` and `SAMPLE_CONTENT` from Task 2.

- [ ] **Step 1: Open Play tonight** (`Main.dc.html` lines 166–191): the `sessions` cards with the level chip, fill bar and spots line, using the board's level colours mapped to `success-soft`, `blue-soft` and `coral-soft`. "See all sessions" and "Join" link to `/open-play`.
- [ ] **Step 2: Venues** (lines 192–220): 3 cards from `SAMPLE_VENUES` with tilted `CourtArt`; the phone version is a rail. Show price only if the sample data has one. Cards link to `/venues/<slug>`; "Browse all venues →" links to `/venues`.
- [ ] **Step 3: How it works** (lines 221–234) with `id="how-it-works"`.
- [ ] **Step 4: Verify** gates plus side-by-side. **Step 5: Commit:** `feat(web): Lander A open play, venues, how it works`

---

### Task 5: Lander A: facilities, testimonial, final CTA; remove old home

**Files:**
- Create: `apps/web/components/site/home/facilities.tsx`, `testimonial.tsx`, `final-cta.tsx`
- Delete: `apps/web/components/home/**`, after moving `motion-presets.ts` to `components/site/shell/motion-presets.ts` if any site component uses it; otherwise delete it.

- [ ] **Step 1: Facilities** (`Main.dc.html` lines 235–266): the venue-owner section with the dashboard mock. Its mini availability bars use `hero`, `ball` and `line-soft`. "List your venue" links to `/sign-up?role=venue`.
- [ ] **Step 2: Testimonial** (lines 267–274): the Apex Racquet Center quote verbatim.
- [ ] **Step 3: Final CTA** (lines 275–285) and `SiteFooter`.
- [ ] **Step 4: Verify** gates. Confirm with `grep -rn "components/home" apps/web` that no imports remain. Do a full-page side-by-side at 1440 and 390.
- [ ] **Step 5: Commit:** `feat(web): finish Lander A and remove old home page`

---

### Task 6: Auth: sign in and sign up

**Files:**
- Create: `apps/web/components/site/auth/auth-brand-panel.tsx`, `sign-in-page.tsx`, `sign-up-page.tsx`, `role-picker.tsx`
- Modify: `apps/web/components/auth/auth-form.tsx`: restyle only. Keep the schema, `authClient` calls, Google flow and error handling as they are.
- Modify: `apps/web/app/(site)/sign-in/page.tsx`, `sign-up/page.tsx`
- Delete: `apps/web/components/auth/auth-page.tsx`, `apps/web/components/auth/auth-brand-panel.tsx`

**Interfaces:**
- Produces: `SignInPage()`, `SignUpPage({ initialRole: "player" | "venue" })`. The sign-up route reads `?role=venue`.

- [ ] **Step 1: Sign in** per `SignIn.dc.html`: a blue `hero` panel 16 px inset with a 32 px radius, the court-line SVG at 14% opacity, the "Your court is waiting." headline with "waiting." in `ball`, and the two tilted cards. The form column has a max width of 420. The phone version follows `MobileSignIn.dc.html` (panel hidden, compact header).
- [ ] **Step 2: Sign up** per `SignUp.dc.html`: a centred card with the Play / List a venue picker (`ToggleGroup`, `aria-pressed`). Choosing "List a venue" shows the venue-name field. **Open question for the user before this step:** the API has no field for role or venue name. Until it does, the venue path signs up normally, hides the venue-name field, and redirects to `/dashboard`. Do not collect a value that is thrown away.
- [ ] **Step 3: Verify** gates. Sign-in and sign-up still work against the local API (`npm run dev`, create a throwaway account). Do a side-by-side at 1440 and 390.
- [ ] **Step 4: Commit:** `feat(web): Court Blue sign in and sign up`

---

### Task 7: Marketplace grid with filters (+ phone drawer)

**Files:**
- Create: `apps/web/lib/venues/filter-venues.ts`, `apps/web/lib/venues/filter-venues.test.mts`
- Create: `apps/web/components/site/venues/marketplace-page.tsx`, `venue-grid-card.tsx`, `filter-panel.tsx`
- Modify: `apps/web/app/(site)/venues/page.tsx`
- Delete: `apps/web/components/venues/**`

**Interfaces:**
- Consumes: `SAMPLE_VENUES`, `type SampleVenue`.
- Produces: `type VenueFilters = { query: string; area: string | null; types: string[]; amenities: string[] }`, `filterVenues(venues: SampleVenue[], filters: VenueFilters): SampleVenue[]`, `parseVenueFilters(params: URLSearchParams): VenueFilters`.

- [ ] **Step 1: Write the failing tests** in `filter-venues.test.mts`:
  - `empty filters return every venue in original order`
  - `query matches name or area, case-insensitive`: "baseline" → The Baseline Club; "IT PARK" → venues whose area includes IT Park.
  - `area null means all areas`
  - `types and amenities require every selected value`
  - `parseVenueFilters reads q, area, type (repeated) and amenity (repeated)`: `?q=apex&area=Banilad&type=Indoor&type=Covered` → `{ query: "apex", area: "Banilad", types: ["Indoor","Covered"], amenities: [] }`.
  If `SampleVenue` lacks a type or amenities field, add the field to the sample data in this task using only the values already present in the moved data (for example the existing indoor/outdoor label). Leave the field empty rather than guess.
- [ ] **Step 2: Run** `npm run test -w web`. Expected: FAIL, module not found.
- [ ] **Step 3: Implement** `filter-venues.ts`, then the page per `Marketplace.dc.html`:
  - header search pill, the "Courts in Cebu City" title row
  - Venues / Open Play / Map view tabs, with Open Play linking to `/open-play`
  - area chips, filter sidebar with checkboxes and price range, the "Playing solo?" card, the venue grid, pagination
  Filters live in the URL (`router.replace`), and the grid renders `filterVenues(SAMPLE_VENUES, parseVenueFilters(searchParams))`. With no results, show an `Empty` state with a "Clear filters" action. Hide the price range slider if the sample data has no prices.

  On phones, follow `MobileMarketplace.dc.html`: filters open in a `Drawer`, chips scroll horizontally, and cards are single-column.
- [ ] **Step 4: Run** the tests (PASS) and the gates, then side-by-side at 1440 and 390.
- [ ] **Step 5: Commit:** `feat(web): Court Blue venue marketplace grid`

---

### Task 8: Marketplace map view

**Files:**
- Create: `apps/web/components/site/venues/map-view.tsx`
- Modify: `apps/web/components/site/venues/marketplace-page.tsx`: render `MapView` when `view=map`

**Interfaces:**
- Consumes: `filterVenues`, `parseVenueFilters`, `SAMPLE_VENUES`.
- Produces: `MapView({ venues: SampleVenue[] })`.

- [ ] **Step 1: Implement** per `MarketplaceMap.dc.html`:
  - filter pills header and a "Grid view" link
  - list column (max 640) with the selected card in a 2 px `primary` border on `blue-soft`
  - the drawn map: water, roads and a park block. Its colours become 3 extra tokens added to Task 1's table and test: `--map-land: #E6ECF5`, `--map-water: #C9DAF0`, `--map-park: #D3E7D6`, plus dark values `#1A2038`, `#16264A`, `#173326`.
  - price pins, "Search as I move the map" pill, zoom buttons
  Hovering or focusing a card highlights its pin (coral, scale 1.12) and the reverse. Pins are positioned from a fixed per-venue `mapX`/`mapY` percentage added to the sample data. This is an illustration, not a real map; a real map is out of scope. On phones, the map view stacks the map (420 px tall) above the list.
- [ ] **Step 2: Verify** that the token test is updated and passing, the gates pass, and the page matches the board side by side.
- [ ] **Step 3: Commit:** `feat(web): marketplace map view`

---

### Task 9: Booking grid logic

**Files:**
- Create: `apps/web/lib/booking/availability-grid.ts`, `apps/web/lib/booking/availability-grid.test.mts`

**Interfaces:**
- Produces:
  - `type CellState = "past" | "booked" | "closed" | "openplay" | "available"` (selection is separate state)
  - `type GridState = { day: number; selected: string[]; showPast: boolean }`
  - `slotKey(court: number, hour: number): string` → `"${court}|${hour}"`
  - `formatHour(hour: number): string`: 6 → "6 AM", 12 → "12 PM", 23 → "11 PM", 24 → "12 AM"
  - `buildRows(args: { openHour: number; closeHour: number; isToday: boolean; nowHour: number; showPast: boolean }): { hour: number; label: string; tag: "Now" | "Morning" | "Afternoon" | "Evening" | null; isPast: boolean; groupStart: boolean }[]` where `label` is `"7 PM – 8 PM"` and `closeHour` is the last starting hour (23)
  - `hiddenPastCount(args): number`
  - `toggleSlot(state: GridState, key: string): GridState`
  - `pickDay(state: GridState, day: number): GridState`
  - `summarizeSelection(selected: string[], courtNames: string[]): { count: number; detail: string }`

  Rules, copied from `VenueBooking.dc.html`'s script:
  - Hours run 6 to 23.
  - For today, rows before `nowHour` are past. They are hidden unless `showPast`.
  - Tag: "Now" on the current hour (today only). "Morning" on hour 6, "Afternoon" on 12. "Evening" on 17, except today, where 17 can be "Now" or past.
  - `groupStart` is true at 12 and 17; it draws the heavier divider.
  - Detail format: `"Court 2 · 7 PM, 8 PM"`, with courts joined by two spaces, a middle dot and two spaces, and hours ascending.

- [ ] **Step 1: Write the failing tests:**
  - `future day shows all 18 rows with Morning, Afternoon, Evening tags`
  - `today at 17 hides 11 past rows and tags 5 PM as Now`: `buildRows({openHour:6,closeHour:23,isToday:true,nowHour:17,showPast:false})` has length 7, first hour 17, tag "Now"; `hiddenPastCount` returns 11.
  - `showPast reveals past rows marked isPast`
  - `today at 23 shows only the 11 PM row` (Review Focus 2)
  - `today at 2 AM hides nothing`: length 18, `hiddenPastCount` 0 (Review Focus 2)
  - `toggleSlot adds then removes a key`
  - `pickDay clears selection and showPast` (Review Focus 3)
  - `summarizeSelection groups by court and sorts hours`: `["1|20","1|19","3|7"]` with names Court 1–6 → `{ count: 3, detail: "Court 2 · 7 PM, 8 PM  ·  Court 4 · 7 AM" }`
- [ ] **Step 2: Run** and confirm the tests FAIL. **Step 3: Implement.** **Step 4: Run** and confirm they PASS.
- [ ] **Step 5: Commit:** `feat(web): booking grid logic`

---

### Task 10: Venue page: hero, facts, availability grid, selection bar

**Files:**
- Create: `apps/web/components/site/venue/venue-page.tsx`, `venue-hero.tsx`, `date-rail.tsx`, `availability-grid.tsx`, `selection-bar.tsx`
- Create: `apps/web/lib/booking/sample-availability.ts`: `getSampleCellState(day: number, court: number, hour: number): CellState`. Port the board's deterministic `status()` function (including the Court 3 18–19 Open Play and the Court 6 12:00 closed cell), with a top comment saying it is sample data until the availability API exists. Also export `SAMPLE_COURTS` (names + subs from the board).
- Modify: `apps/web/app/(site)/venues/[slug]/page.tsx`

**Interfaces:**
- Consumes: everything from Task 9, `SAMPLE_VENUES`, `CourtArt`.
- Produces: `VenuePage({ slug })`, `AvailabilityGrid({ courts, days, getCellState, priceLabel, onChange })`, `SelectionBar({ count, title, detail, onClear, href })`.

- [ ] **Step 1: Hero and facts** per `VenueBooking.dc.html` lines 1–78: title first, then the photo mosaic built from `CourtArt` tiles, the fact strip, and a sticky section nav (Availability, Open Play, About, Location) with anchors.
- [ ] **Step 2: Availability** per lines 79–120:
  - heading and the exact subtitle, plus the legend
  - date rail: 14 days, `aria-pressed`, the "N open" count with the board's colour rule (fewer than 7 → `coral-soft-foreground`, otherwise `success`; selected day → `hero-muted`)
  - one scroll box (max-height 620, min-width 860), with the sticky header row and a sticky time column
  - the past-hours toggle button
  - cells as `<button>`s, min height 48, rounded 12, with `aria-pressed` and `aria-label` "Court 2 7 PM available"
  - cell styles per state from the board: available = `border-input` on `card`; selected = `bg-primary` + check + shadow; booked = `bg-line-soft text-disabled-foreground`, disabled; closed = dashed `closed-border` + `closed`, disabled; open play = `coral-soft` / `coral-soft-foreground` / `coral-border`, linking to `#open-play`; past = `surface-soft`, empty, disabled
  - The "Now" tag is a `coral` pill, and the now row gets an inset 2 px `coral` top line.
  - Available cells show the price from the existing `booking-panel.tsx` slot data for that hour, or "Book" if none. Never show a placeholder. Move that price data into `sample-availability.ts` as `getSamplePrice(hour: number): number | null` now, because Task 11 deletes `components/venue-detail/`.
- [ ] **Step 3: Selection bar** per lines 182–end: sticky bottom, visible only when count > 0. Title "N slots selected · Today, Nov 7" format, the detail line, Clear, and a Continue `PillLink` to the Task 12 confirmation URL.
- [ ] **Step 4: Phone** per `MobileBooking.dc.html` lines 1–109:
  - photo, info, sticky Book / Open Play / About tabs (`Tabs`)
  - "By court" / "All courts" toggle. By court shows one court's hours as a list with NOW / MORNING / AFTERNOON / EVENING group heads; All courts shows the same grid, scrolling horizontally.
  - the same `showPast` toggle, and the sticky bottom bar (lines 140–end)
- [ ] **Step 5: Verify** the gates, then click through: select 2 slots, change the day (selection clears), show past hours, and tab through the cells with the keyboard (focus ring visible). Compare side by side with both boards.
- [ ] **Step 6: Commit:** `feat(web): venue page availability grid`

---

### Task 11: Venue page: Open Play, About, Location

**Files:**
- Create: `apps/web/components/site/venue/venue-open-play.tsx`, `venue-about.tsx`
- Delete: `apps/web/components/venue-detail/**`, after moving any real data (description, amenities, rules, location, hours) into `sample-venues.ts` for The Baseline Club

- [ ] **Step 1: Open Play section** per `VenueBooking.dc.html` lines 121–134: the 3 session cards, linking to `/open-play`.
- [ ] **Step 2: About + Location** per lines 135–181:
  - description, amenity grid (6 icons from the board's `ic` paths), house rules, hours card, contact, and the drawn map tile with a Directions `PillLink` (Google Maps search URL built from the venue address)
  - Rules: drop "Cancellation policy: [POLICY]" unless the existing venue-detail data has a policy string.
  - Hours and phone: use existing data or omit the row.
  - On phones this is the About tab content (`MobileBooking.dc.html` lines 110–139).
- [ ] **Step 3: Verify** gates and side-by-side. **Step 4: Commit:** `feat(web): venue page open play and about`

---

### Task 12: Booking confirmed page

**Files:**
- Create: `apps/web/lib/booking/confirmation.ts`, `apps/web/lib/booking/confirmation.test.mts`
- Create: `apps/web/components/site/booking/booking-confirmed-page.tsx`, `apps/web/app/(site)/bookings/confirmed/page.tsx`

**Interfaces:**
- Consumes: `SAMPLE_VENUES`, `SAMPLE_COURTS`, `formatHour`, `summarizeSelection`.
- Produces:
  - `buildConfirmationHref(args: { slug: string; date: string /* YYYY-MM-DD */; slots: string[] }): string` → `/bookings/confirmed?venue=<slug>&date=<date>&slot=1|19&slot=1|20`
  - `parseBookingConfirmation(params: URLSearchParams, venueSlugs: string[]): { ok: true; slug: string; date: string; slots: { court: number; hour: number }[] } | { ok: false }`

- [ ] **Step 1: Write the failing tests:**
  - `round-trips through buildConfirmationHref`
  - `rejects a missing venue, an unknown venue, a bad date, no slots, or a slot outside 0–5 courts / 6–23 hours` (Review Focus 4)
  - `dedupes repeated slots and sorts them by court then hour`
- [ ] **Step 2: Run** and confirm FAIL. **Step 3: Implement** the module, then the page per `Booked.dc.html` and `MobileBooked.dc.html`:
  - ball check badge, "You're booked!"
  - blue ticket with the notch divider: venue · court, date, time range, where, players
  - Payment card. Show the subtotal from the sample prices if they exist; otherwise show only the "Paid" chip and the line items without amounts.
  - Add to calendar: an `.ics` download built client-side from the parsed data.
  - Directions; Open Play upsell. The join-link field is hidden until real join codes exist; keep the headline and CTA linking to `/open-play`.
  - The booking reference line ("Booking #[REF]") is omitted. `{ ok: false }` renders an `Empty` state, "We couldn't find that booking", with a link to `/venues`.
  - Wire the Task 10 Continue button to `buildConfirmationHref`.
- [ ] **Step 4: Run** the tests (PASS) and the gates. Then go end to end in the browser: select 2 slots, Continue, and check that the confirmation shows the right court and hours. Visit `/bookings/confirmed?venue=nope` and see the not-found state.
- [ ] **Step 5: Commit:** `feat(web): booking confirmed page`

Note: this page confirms a UI selection only. Creating a real booking through the API is a separate ticket. Say so in the PR.

---

### Task 13: Remaining public pages on the new shell

**Files:**
- Modify: `apps/web/components/open-play/open-play-page.tsx`, `open-play-join-page.tsx`: swap `AuthHeader`/`LandingFooter` for `SiteHeader`/`SiteFooter`, and replace any hard-coded lime or slate classes with tokens. No layout redesign; there is no board for these.
- Modify: `apps/web/app/not-found.tsx`, `apps/web/app/error.tsx`: if they render public chrome, use the site shell and wrap in `.site-theme`.
- Delete: `apps/web/components/auth/auth-header.tsx` and `apps/web/components/home/landing-footer.tsx` once `grep` shows no users.

- [ ] **Step 1: Implement.** **Step 2: Verify** gates; `/open-play` and a join link render with the Court Blue header and footer, and Open Play data still loads with its loading state. **Step 3: Commit:** `refactor(web): move open play pages onto the site shell`

---

### Task 14: Visual QA, dark mode and final gates

**Files:** fixes only, in whichever components the checks flag.

- [ ] **Step 1: Screenshot sweep.** For each route in the README table, screenshot at 1440×900 full page and 390×844 full page. Compare against the board side by side and fix any difference in font, weight, size, colour, radius, spacing or order.
- [ ] **Step 2: Long-name check** (Review Focus 5). Temporarily rename one sample venue to "The Very Long Pickleball Venue Name Club Cebu" (40+ characters). At 390 px, check that the venue cards, the venue hero, the selection bar and the ticket have no horizontal page scroll (`document.documentElement.scrollWidth === 390`). Then revert the rename.
- [ ] **Step 3: Dark mode.** Add `class="dark"` on `<html>` and check every route for readable contrast (body text ≥ 4.5:1) and that no surface stays white.
- [ ] **Step 4: Dashboard check** (Review Focus 1). `/dashboard` and `/settings` look identical to `main`.
- [ ] **Step 4b: Impeccable checks.** Run `/Users/jpatrickzxc/.claude/plugins/cache/impeccable/impeccable/4.8.0/skills/impeccable/scripts/impeccable detect --json apps/web/components/site apps/web/app/(site)` once. Then follow that skill's `reference/audit.md` (accessibility, responsiveness, performance) over the redesigned routes. Fix findings unless the fix would change the approved look; list those for the user instead.
- [ ] **Step 5: Gates.** Run `npm run test -w web && npm run typecheck -w web && npm run lint -w web && npm run build -w web`; all must pass. Then run the `ui-consistency-checker` agent on the branch diff.
- [ ] **Step 6: Commit:** `fix(web): Court Blue visual QA fixes`

## Out of scope

- A real availability API, creating bookings from the venue page, payments, booking references, and Open Play join codes.
- An interactive map provider.
- Redesigning the dashboard or settings, and a public dark-mode toggle.
- Venue-owner onboarding (role or venue name on sign-up) until the API supports it.
