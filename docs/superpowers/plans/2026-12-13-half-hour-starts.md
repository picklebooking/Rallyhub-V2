# Opening-time booking grid implementation plan

Spec: `docs/superpowers/specs/2026-12-13-half-hour-starts-design.md`.

Keep branch `feat/storefront-p1`. Local commits only; no push, history rewrite, dependencies or migrations. Exclude next-env.d.ts and FEATURE-AUDIT-2026-12-13.md.

1. Revert 42224a3, then e7b6dbf with git revert. Remove overlapping-tile guards, capacity algorithms and openStartCount. Restore minute-aware labels in the new implementation.
2. Write failing API tests for opening-relative online alignment, staff grid/half-hour permissions, overnight windows, complete closing tiles, continuous 24-hour days, occupancy and transactional online/Open Play/manual callers. Implement an explicit ONLINE/STAFF alignment policy in booking rules and all call sites. Keep all tenant and venue predicates, locks, overlap checks and pricing intact.
3. Write failing web tests for minute labels and staff time options on the selected weekday, including previous-day overnight windows. Implement the staff dropdown using weekly opening hours; label the existing setting as staff-only. Online one-hour tile selection and raw available-slot counts stay simple.
4. Run web tests, typecheck, lint and build; API tests, targeted lint and Nest compile without Prisma generation. Inspect served pages when possible; report unavailable browser/database/provider checks.
5. Commit implementation and updated documentation locally. Verify no overlap-only code remains and excluded files stay outside commits.

## Call-site review and results

- Availability explicitly evaluates ONLINE. The online reservation transaction (including Open Play and the legacy booking adapter) uses ONLINE; the manual transaction passes STAFF independently of its existing horizon override. Payment rechecks select the mode from the stored reservation source; the existing paid-confirmation exception remains unchanged.
- Open Play join/leave/enable/visibility operate on an existing booking and do not call booking-rule alignment. They were inspected and left unchanged. No tenant/venue predicates, authorization checks, locks, occupancy checks or pricing logic were changed.
- Red/green tests cover opening-relative online grids under either setting, additional staff starts, the actual online/Open Play/manual transaction boundary, per-weekday and previous-day overnight staff options, whole-hour selection at :30 and across midnight, and minute-aware labels. Closed weekdays report outside-opening-hours; there is no active grid against which to align them.
- Final verification: 282 web tests; web typecheck, lint and production build; 987 API tests passed. 576 existing DB-dependent tests were skipped because TEST_DATABASE_URL is unset. Targeted API lint and Nest compile (`npm exec -w api -- nest build`) passed without Prisma generation. Impeccable detector: no findings.
- Overlap-only helpers, guards and openStartCount are absent from apps/packages. One-hour selection, raw slot counts and the original summary contract remain in use. The 90-minute preview option was removed from the renamed staff start-time control because it does not describe the new setting.
- Interactive browser/theme screenshots and a live booking/payment walkthrough were not run: the browser Node REPL tool is unavailable. No real booking, password or venue setting was changed for verification. No dependencies installed, migrations or pushes.

Read-only runtime verification passed: six public venue summaries had no openStartCount, and the inspected venue returned 32 tiles across two courts with a single 60-minute phase. The temporary server was stopped. Additional mock transaction tests reject a foreign-venue court for both online and manual booking before inserts; all venue-scoped lock predicates are unchanged. Database HTTP fixtures were reviewed for old alternate-start assumptions; the configured overnight fixture now opens on :30 to match its :30 booking cases.
