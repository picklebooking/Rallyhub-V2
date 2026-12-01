# Code sweep and frontend structure audit — 2026-12-01

## Scope and result

The initial sweep reviewed `apps/web`, `apps/api`, `packages/ui`, and `packages/shared` on the venue-admin redesign merged as PR #62. Three subagents independently reviewed frontend structure, frontend unused code, and API/shared code. The follow-up cleanup is based on `main` at `044a467`.

**Verdict:** The frontend is mostly modular. All 24 route `page.tsx` files are 7–24 lines and delegate to feature components. Venue dashboard sections are separated; app-specific UI is under `apps/web/components/venue-admin/ui`, reusable primitives are under `packages/ui`, API wrappers are under `apps/web/lib/api`, TanStack Query logic is under `apps/web/hooks`, and validation is under `apps/web/lib/validations`. The sweep found no direct HTTP calls or TanStack Query hooks inside the inspected feature components. This follow-up removes confirmed orphan code, restores dashboard theme mode inheritance, and extracts the closure form and public venue loading skeleton. Remaining larger file splits are listed below as follow-ups.

## Follow-up implementation

- Removed all confirmed unused app modules listed below, the two unreferenced API interfaces, and the unused `CreateCourtBooking`/`CreateCourtSchedule` classes. Kept `CreateBookingResponse` and all shared package exports.
- Removed the unused React namespace import from the shared data-table demo.
- Dashboard theme tokens now follow the persisted site theme mode, including dark mode, rather than forcing light tokens.
- Moved the closure form out of its dialog wrapper and the public venue loading skeletons into a focused component file without changing their rendered markup.
- Deferred splitting the remaining long theme provider, public venue content, marketplace data flow, and large Open Play modules. Those changes alter bigger ownership boundaries and are best scoped alongside related feature work; no app behavior change required them in this cleanup.

## Structure and maintainability

| Priority   | Finding                                                                                             | Evidence and recommended change                                                                                                                                                                                                                                                                                 |
| ---------- | --------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Medium     | Theme provider mixes data, storage, DOM token application, and React context in 553 lines.          | `apps/web/components/theme/brand-theme-provider.tsx:82,297,414,479`. Split preset/token data and storage helpers from the provider. Its preference parser explicitly coerces color mode to `light` at line 489; resolve that against the repository's light/dark requirement before claiming dark mode support. |
| Medium     | Public venue page holds the page flow, two skeleton components, and content rendering in 376 lines. | `apps/web/components/site/venue/venue-page.tsx:35,63,85,103`. Extract skeletons and the large content section into focused files.                                                                                                                                                                               |
| Low–medium | Closure dialog contains a long nested form.                                                         | `apps/web/components/venue-admin/calendar/closure-dialog.tsx:59,290` (313 lines total). Move `ClosureForm` to its own file while keeping the current redesigned UI and behavior.                                                                                                                                |
| Low        | Marketplace page combines URL state, filtering, price/sort/pagination calculations, and rendering.  | `apps/web/components/site/venues/marketplace-page.tsx:36,73` (320 lines). Extract a view-model hook or the filter/pagination controls.                                                                                                                                                                          |
| Low        | Onboarding validation also owns API error mapping and request conversion.                           | `apps/web/lib/validations/onboard.ts:237-281`. Put those mapping functions beside the onboarding API/view logic; leave the Zod schema in validations.                                                                                                                                                           |
| Medium     | Open Play backend files are cohesive but large.                                                     | `apps/api/src/open-play/open-play.repository.ts` (648 lines) and `open-play.service.ts` (422 lines). Split read/query work from state transitions when next editing this feature.                                                                                                                               |
| Low        | Venue controller aggregates several subresources even though methods delegate to services.          | `apps/api/src/venues/venues.controller.ts:55-257`. Consider separate controllers for images, payment settings, and booking settings when those routes next change.                                                                                                                                              |
| Low        | A closure query sits in the reservations repository.                                                | `apps/api/src/reservations/reservations.repository.ts:87`. Move it into the closure repository if that module grows.                                                                                                                                                                                            |

The venue dashboard itself is well composed: `apps/web/components/venue-admin/overview/overview-page.tsx` imports separate sections, and the route files remain thin. A few components contain small local subcomponents; that pattern is reasonable. The files above are the ones where nesting now makes scanning and ownership harder.

## Unused code candidates

### Confirmed unused in this repository

These tracked modules have no in-repository importer; they are not merely unused local variables. Check for out-of-repository consumers before deleting anything that is part of a public package or documented tool.

| Priority | Modules                                                                                                                                                  | Note                                                                                                                                                                       |
| -------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| High     | `apps/web/hooks/dashboard/use-usage-data.ts`; `apps/web/lib/validations/open-play.ts`                                                                    | The first contains hardcoded sample revenue; the second is a legacy booking schema/mapper. Neither is used by the current flow.                                            |
| Medium   | `apps/web/components/site/home/features.tsx`, `facilities.tsx`, and their sole dependency `apps/web/lib/site/home-content.ts`                            | Superseded homepage sections; the active home page imports neither.                                                                                                        |
| Medium   | `apps/web/components/theme/appearance-customizer.tsx`; `apps/web/components/shared/animated-counter.tsx`                                                 | No in-repository importer. Verify no intended future route uses them before removal.                                                                                       |
| Low      | `apps/web/hooks/api/use-api-health.ts` and its sole dependency `apps/web/lib/api/health.ts`; `apps/web/lib/api/users.ts`; `apps/web/lib/court-images.ts` | No in-repository importer.                                                                                                                                                 |
| Medium   | `apps/api/src/interface/IGenericUsers.interface.ts`, `ICourtBooking.interface.ts`; `apps/api/src/models/create-booking.model.ts:3,22`                    | The two interfaces and `CreateCourtBooking`/`CreateCourtSchedule` classes have no references. **Keep** the active `CreateBookingResponse` in `create-booking.model.ts:40`. |

### Verify before removal

- `packages/shared/api/courts.d.ts` exports `CreateCourtRequest` and `UpdateCourtRequest`; `api/venues.d.ts` exports `CreateVenueRequest`; `api/open-play.d.ts` exports `EnableOpenPlayRequest`. They have no in-repository consumer beyond `packages/shared/index.d.ts`, but shared-package exports may be used externally.
- `packages/ui/src/components/checkbox-demo.tsx`, `data-table-demo.tsx`, `dropdown-menu-demo.tsx`, and `input-otp-demo.tsx` have no in-repository importer. `packages/ui/package.json` uses wildcard component exports, so treat these as candidates, not proven dead public API. Do not remove ordinary shadcn primitives solely because the app does not currently import them.
- `packages/ui/src/components/data-table-demo.tsx:3` has one definite unused `React` import.

## Checks and limits

- TypeScript `noUnusedLocals`/`noUnusedParameters` probes passed for the web and API projects. They cannot detect entire exported modules with no importer; the reference sweep found those separately.
- The equivalent strict UI probe identified only the unused `React` import in `data-table-demo.tsx`.
- Findings above are static reference and structure findings. This was not a browser visual audit or a performance profile.
- The product audit tracker was separately refreshed in [GitHub issue #50](https://github.com/picklebooking/rallyhubv2/issues/50); it now distinguishes shipped work, remaining features, deferred decisions, and technical follow-ups.

## Suggested cleanup order

1. Remove confirmed orphan app modules and API interfaces after a final check for external consumers; retain active exports in mixed files.
2. Decide whether dark mode is still a product requirement, then align the theme provider and repository guidance.
3. Split the theme provider, public venue page, and closure form along their existing responsibilities.
4. Split Open Play reads/transitions and venue subresource controllers when those areas next receive feature work.
