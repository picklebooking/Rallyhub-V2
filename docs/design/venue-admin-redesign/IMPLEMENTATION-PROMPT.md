# Task: implement the venue-admin redesign, 1:1 with the approved design

You are the orchestrator. Implement the redesigned venue-admin workspace in `apps/web`, matching the approved design exactly: fonts, sizes, spacing, colours, radii, borders, shadows, icons, copy, layout and states. Where something has no backend yet, show it with a "Coming soon" badge (rules below). Drive the work with subagents as described in "Execution plan". Do not implement the pages yourself except the foundation phase.

## Usage budget: no Opus subagents

Usage is limited. Every subagent you spawn MUST be started with the model override set explicitly to `sonnet` (use `haiku` only for trivial lookups). Never spawn a subagent on Opus or Fable, never leave `model` unset (an unset model inherits yours and may resolve to Opus), and don't pick agent types whose definition pins a larger model. Page lanes use `sonnet`. Reviews use `sonnet` too. Use at most 3 subagents at once, and don't re-spawn a lane for a small fix you can make yourself. If you are unsure which model an agent will run on, set `model: "sonnet"` anyway.

## Source of truth (read first)

1. `AGENTS.md` and `CLAUDE.md` at the repo root. They override anything here if they conflict.
2. The design source in `docs/design/venue-admin-redesign/`:
   - `rh.css` holds ALL tokens, shell, component and icon styles. Treat every value as a spec.
   - `Main.dc.html` (Overview), `Calendar.dc.html`, `Bookings.dc.html`, `OpenPlay.dc.html`, `Courts.dc.html`, `Rates.dc.html` (Rates and hours), `Team.dc.html`, `Settings.dc.html` (Venue settings), `Payments.dc.html`, `PaymentSettings.dc.html`.
   - `canvas.json` gives the artboard sizes (1440 wide).
   - The `.dc.html` files are plain HTML plus the shared `rh.css` classes (`.card`, `.kpi`, `.chip`, `.tbl`, `.seg`, `.tab`, `.tg`, `.evt`, `.cal`, `.side`, `.top`, `.page`, `.ph`, ...). The markup between `<x-dc>` tags is the exact structure. Ignore the `<script type="text/x-dc">` block except the `theme` prop, which maps to our existing light/dark mode.
3. The live design, if you can reach it: https://claude.ai/artifact/9b8V7pJPnGhw6az5Pjxnch (private; open an artboard with `#artboard-Main`, `#artboard-Calendar`, etc. in a signed-in browser). If you cannot open it, the files above are enough. Do not guess from memory.

## Hard rules

- **1:1 fidelity.** Heading font is Poppins (weights 500/600/700) and body font is Inter (400/500/600) across the whole venue workspace. Use the exact px sizes, line-heights, letter-spacing, paddings, gaps, radii, border colours, and the exact icon shapes (the icons in `rh.css` are Lucide paths; use `lucide-react` equivalents at the same sizes: 18px default, 15px `.s`, 22px `.l`). Copy text verbatim. Don't "improve" or reinterpret.
- **Tokens, not hex.** Map the `rh.css` custom properties (`--bg`, `--surface`, `--surface-2`, `--fg`, `--fg-2`, `--fg-3`, `--line`, `--primary`, `--primary-soft`, `--primary-soft-fg`, `--ok/-soft`, `--warn/-soft`, `--bad/-soft`, `--info/-soft`, `--ball`, `--ring`) onto the shared theme tokens in `packages/ui/src/styles/globals.css` (court-blue block). Add new semantic tokens (e.g. success/warning/info soft + text) there for both light and dark. Never hardcode hex or use ad hoc tints like `bg-green-50` in components. Both themes must work; the dark values are in `rh.css` under `.rh.dark`.
- **Repo conventions** (see `AGENTS.md`): prefer `@workspace/ui` primitives (Button, Card, Badge, Tabs, Switch, Select, Input, Table, etc.) over native HTML, styled with variants or tokens to match the design. If a needed primitive doesn't exist, check the shadcn MCP registry first, then STOP and ask the user before running `shadcn add`. Forms use React Hook Form + Zod; server state uses TanStack Query hooks in `apps/web/hooks/`; HTTP goes through `apps/web/lib/api/`; shared contract types come from `@workspace/shared` (type-only). Components that render query data must handle `isPending`/`isLoading`.
- **Keep it clean and modular.** Small focused components in the existing `apps/web/components/venue-admin/<page>/` folders. No 800-line page files. Extract repeated patterns into shared components instead of copying markup. Separate data (hooks), view-model mapping, and presentational components. No `any`, explicit return types, accessible markup (real buttons/links/labels, `aria-label` on icon-only buttons, `role="switch"` on toggles, 4.5:1 text contrast), no dead code or leftover commented blocks.
- **Behaviour must not regress.** Existing data flows, hooks, mutations, routing, validation, permissions and the venue-closures work currently in the working tree keep working. This is a visual and structural redesign, plus new static UI where noted. Do NOT build new backend endpoints or Prisma changes in this task.
- **Git hygiene.** Check `git status` first. There is unrelated uncommitted work (venue closures, schema changes); do not revert, reformat or stage it. Do not commit or push unless the user asks. If asked to commit, add no Claude/co-author attribution lines in this repo.
- Do not run `npm install` or Prisma migrations. If a dependency is needed, tell the user the exact command.

## The "Coming soon" rule

For each UI element in the design, decide whether a real backend/contract exists today by checking `apps/api/src/**` and `packages/shared`. Do this audit up front and write it to `docs/design/venue-admin-redesign/BACKEND-COVERAGE.md` (page, element, backed? yes/no, source file or "none").

- **Backed:** wire it to the real data and behaviour that already exist. Where the design shows a field the API lacks (e.g. a stat that isn't returned), treat that field as not backed.
- **Not backed:** render the exact designed UI, but
  1. show a small shared `ComingSoonBadge` (use the existing Badge primitive; same size/shape everywhere; placed next to the section title, or on the control for single controls),
  2. show values as "—" or an empty-state of the same dimensions (never fake numbers or a fake chart presented as real),
  3. disable controls (`disabled` + `aria-disabled`) so they cannot be mistaken for working ones,
  4. keep layout dimensions identical so the page still matches the design.
- Likely not backed (verify, don't assume): the `⌘K` search, the notification bell and its dot, revenue/peak-hours/top-players/utilisation analytics and trend deltas, the "Needs your action" aggregation, remittance and platform-fee breakdown, Maya and bank-transfer methods, "Copy from another venue", Export/CSV, bulk "Verify all", the pricing-insight card, the Help center link target, and the profile-strength checklist if it has no source. Entire pages or sections whose data exists (bookings, courts, rates and hours, open play, team, venue settings/photos, payments and payment settings, closures) must be wired for real.
- Never put the badge on something that works.

## Execution plan

### Phase 0: foundation (you do this yourself, single lane, before any page work)

1. Read `AGENTS.md`, the current `components/venue-admin/shell/*`, `venue-workspace-shell.tsx`, existing `@workspace/ui` components and `globals.css`.
2. Do the backend-coverage audit (above) and the tokens/fonts work: make Poppins and Inter available in the workspace and map all design tokens for light and dark.
3. Build the shared shell and primitives, reused by every page, and have them reviewed before dispatching:
   - Sidebar: logo, venue switcher, grouped nav (Operate: Overview, Calendar, Bookings, Open Play · Manage: Courts, Rates and hours, Team · Money: Payments with its count badge · bottom: Settings, Help center, "Venue is live" card), including active state and the existing venue-param handling and ready/hidden logic.
   - Top bar: collapse toggle, breadcrumbs, search, bell, account chip.
   - Page header (eyebrow, title, description, actions), stat/KPI card, status chip, segmented control, underline tabs, data-table wrapper with pagination footer, section card with header/footer, banner, list row, progress bar, avatar, toggle row, field wrapper, `ComingSoonBadge`.
   - Put them under `apps/web/components/venue-admin/shell/` and `apps/web/components/venue-admin/ui/` (or the closest existing convention). Write down their props and usage in a short `docs/design/venue-admin-redesign/COMPONENTS.md` so lanes reuse them instead of re-inventing.
4. Run `npm run typecheck -w web` and confirm the shell renders with the existing pages before moving on. Review your own foundation for fidelity against `rh.css` (sidebar 248px, top bar 60px, page padding 28px, max width 1400px, etc.).

### Phase 1: page lanes (subagents, 3 at a time, in waves)

Dispatch one subagent per lane, up to 3 in parallel per wave, waiting for a wave to finish and be reviewed before starting the next. Lanes in a wave must not touch the same files.

- Wave 1: Lane A Overview (`Main.dc.html`), Lane B Calendar (`Calendar.dc.html`, incl. the closures panel), Lane C Bookings (`Bookings.dc.html`).
- Wave 2: Lane D Open Play (`OpenPlay.dc.html`), Lane E Courts (`Courts.dc.html`), Lane F Rates and hours (`Rates.dc.html`).
- Wave 3: Lane G Team (`Team.dc.html`), Lane H Venue settings (`Settings.dc.html`), Lane I Payments plus Payment settings (`Payments.dc.html`, `PaymentSettings.dc.html`).

Each lane's brief must include: the page's source file in `docs/design/venue-admin-redesign/`, `rh.css`, `COMPONENTS.md`, its section of `BACKEND-COVERAGE.md`, the rules in this prompt, and these constraints:

- Own only that page's folder under `components/venue-admin/`, its route under `app/(protected)/venue-admin/**`, and its own hooks/api/validation files. **Do not edit** the shell, the shared UI components, `globals.css`, `packages/shared`, or another lane's files. If you need a shared change, stop and report it; the orchestrator will make it.
- Reuse the shared components. Only create page-local components for page-specific pieces (e.g. the calendar grid, court card).
- Compare your result to the design source section by section (sizes, spacing, copy, icons, states, light and dark) and fix differences before reporting.
- Verify narrowly: `npm run typecheck -w web` and lint on touched files. Only ONE lane per wave may run API Jest, and only if it touched `apps/api` (it normally shouldn't). Don't run builds in parallel.
- Report: files changed, what is wired to real data, what got the Coming-soon treatment, any deviations from the design and why.

After each wave, review every lane's diff yourself (or with the `code-reviewer` and `ui-consistency-checker` agents): fidelity, token usage, duplicated markup that should be shared, accessibility, and regressions. Send fixes back to the same lane or fix small things yourself.

### Phase 2: whole-app verification

1. Run `npm run typecheck`, `npm run lint`, `npm run build -w web`, and `npm run test -w api` (only if the API was touched).
2. Start the dev server and visually check every page at 1440px wide in light and dark mode against the artboards, and at ~390px wide to confirm nothing breaks (the design's sidebar stacks above the content on narrow screens; tables scroll horizontally inside their card). Fix discrepancies.
3. Confirm: every non-backed element has the badge and is disabled; no working element has the badge; no hardcoded colours; no files over ~300 lines without a reason; no duplicated shell markup across pages.
4. Final report to the user: per-page status (done/partial), the backend coverage table, deviations from the design with reasons, anything that needs a `shadcn add` or dependency approval, and follow-ups (e.g. which backends would unlock the badged sections).

Start with Phase 0. Don't dispatch page lanes until the foundation is reviewed.
