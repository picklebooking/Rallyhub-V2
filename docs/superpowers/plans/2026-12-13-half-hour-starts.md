# Half-hour Start Times Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Players at 30-minute venues can book online starting on the half hour.

**Architecture:** Availability emits overlapping one-hour tiles every 30 minutes; selection and counting enforce non-overlap. Booking duration and pricing are unchanged.

**Tech Stack:** NestJS, Next.js, Jest (api), `node:test` (web).

**Spec:** `docs/superpowers/specs/2026-12-13-half-hour-starts-design.md`

## Global Constraints

- Branch `feat/storefront-p1`. Commit locally; do not push. No Claude attribution. No migrations, no new dependencies.
- Hourly venues: tiles, labels and open-slot counts are unchanged (keep their current closing-time behaviour).
- Durations stay whole hours; each hour is priced by its start time.

## Review Focus

- 23:30 across two continuously open days, with maximum duration 1 and 3.
- A restored selection holding 07:00 and 07:30 on one court: keeps 07:00 only.
- Opening time 07:15 or 07:30 on a half-hour venue: first tile is 07:30.
- A booking at 08:00 to 09:00 blocks the 07:30, 08:00 and 08:30 tiles, not 07:00 or 09:00.
- A manual booking at 07:30 on a venue later switched to hourly still blocks the 07:00 and 08:00 tiles.

---

### Task 1: API availability and counts

**Files:** `apps/api/src/public/availability.ts`, `public.service.ts`, their specs, `packages/shared/api/public-venues.d.ts`.

**Produces:**
- `countOpenHours(startMinutes: readonly number[]): number` (most non-overlapping one-hour bookings for one court, greedy earliest first)
- `TodayAvailabilitySummary.openStartCount: number` (distinct open start times across courts)
- `openSlotCount` = sum of `countOpenHours` per court; `starts` may include half hours.

- [x] Write failing tests: step 30 vs 60; half-hour opening; closing 21:00 gives last tile 20:00 and none at 20:30; midnight tail (for half-hour venues on continuous full days the tail is `(maxDurationHours - 1) * 60 + 30`), next day closed, next day occupied; `countOpenHours([540,570,600,630])` is 2; two courts with identical starts.
- [x] Run `npm run test -w api -- public`, expect FAIL; implement; PASS; `npm run build -w api` equivalent without Prisma generation is fine. Commit `feat(api): half-hour start availability`.

### Task 2: Web selection, labels and counts

**Files:** `apps/web/lib/booking/{selection,pending-selection,availability-grid}.ts` and their tests, `components/site/venue/{availability-grid,court-slot-picker}.tsx`, `hooks/booking/use-venue-selection.ts`, `components/site/home/today-board.tsx`, and any other `formatHour` or slot-count caller that receives half hours.

**Produces:**
- `overlapsSelection(cells: readonly SelectedCell[], cell: SelectedCell): boolean` (same court, starts less than 3600000 ms apart, excluding the identical cell)
- `countOpenHours(startMinutes: readonly number[]): number` in `lib/booking`, same rule as the API

- [x] Write failing tests: `toggleCell` will not add an overlapping cell and still removes a selected one; `selectionToItems` and `reconcileSelection` keep the earlier of an overlapping pair; cells an hour apart still join; `formatHour(7.5)` is `7:30 AM`, `formatHour(7)` stays `7 AM`, `formatHour(24.5)` is `12:30 AM`; `countOpenHours` cases.
- [x] Run `npm run test -w web`, expect FAIL; implement; PASS.
- [x] UI: overlapping tiles are disabled with an accessible reason and re-enable on deselect; court cards and date rail use `countOpenHours` per court; the home board's "+N more" uses `openStartCount`.
- [x] Run web test, typecheck, lint, build and `npm run test -w api`. Commit `feat(web): book half-hour start times` with the spec and this plan.

## Execution notes

- Both tasks followed red/green tests. Replaced the old test that deliberately required only whole-hour slots for HALF_HOUR venues.
- Public summaries now extend occupancy reads past midnight on continuous full-day windows, while filtering out following-day starts before counting today's capacity. The two-court test covers the 23:30 start, distinct start totals and the occupancy read boundary.
- Preserved hourly closing-time behavior. Tests cover all blocking kinds, half-hour manual occupancy on an hourly grid, opening rounding, closing cutoff, maximum-duration 1/3 midnight tails and next-day closures/occupancy.
- The generated 16:30 start is checked against the same server booking rules used on create; a two-hour run prices one day-rate hour plus one evening-rate hour. No real reservation was created for verification.
- Selection conversion, restoration and rendered selections use earliest-first non-overlap. Unavailable earlier cells do not suppress a later available cell. ISO start strings are preserved, including half-hour and midnight cases.
- Final checks: 282 web tests; web typecheck, lint and production build; 981 API tests passed. 576 existing DB-dependent API tests were skipped because TEST_DATABASE_URL is unset. The new password-reset tests run without it. Targeted API lint and Nest compilation passed, using `npm exec -w api -- nest build` without Prisma generation.
- Impeccable's detector reported no findings. HTTP checks passed for recovery pages, token/missing/error states, noindex/no-referrer and the public venue summary's openStartCount field.
- Interactive browser/theme screenshots, a real-provider reset email and a live sign-in/resume/booking walkthrough were not run because the browser Node REPL tool is unavailable. Unit tests cover resume persistence and overlapping restored cells. No real account password or venue setting was changed for testing.
- No dependencies installed, migrations, push or PR updates. Temporary verification servers were stopped. next-env.d.ts and FEATURE-AUDIT-2026-12-13.md remain outside commits.
