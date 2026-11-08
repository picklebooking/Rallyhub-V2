"use client"

import { useState } from "react"
import Link from "next/link"
import { usePathname, useRouter, useSearchParams } from "next/navigation"
import { RiArrowLeftSLine, RiMapLine, RiSearchLine, RiSoundModuleLine } from "@remixicon/react"

import { Button } from "@workspace/ui/components/button"
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyTitle } from "@workspace/ui/components/empty"
import { Input } from "@workspace/ui/components/input"
import { cn } from "@workspace/ui/lib/utils"

import { AccountMenu } from "@/components/auth/account-menu"
import { RallyHubLogo } from "@/components/site/shell/logo"
import { SiteFooter } from "@/components/site/shell/site-footer"
import { authClient } from "@/lib/auth/auth-client"
import { EMPTY_VENUE_FILTERS, filterVenues, parseVenueFilters, serializeVenueFilters, type VenueFilters } from "@/lib/venues/filter-venues"
import { SAMPLE_VENUES } from "@/lib/venues/sample-venues"

import { FilterPanel, SoloCard } from "./filter-panel"
import { MapView, type MapPill } from "./map-view"
import { VenueGridCard } from "./venue-grid-card"

const PAGE_SIZE = 12

function unique(values: string[]): string[] {
  return [...new Set(values)]
}

const AREAS = unique(SAMPLE_VENUES.map((v) => v.area))
const TYPE_OPTIONS = unique(SAMPLE_VENUES.flatMap((v) => v.courtTypes))
const AMENITY_OPTIONS = unique(SAMPLE_VENUES.flatMap((v) => v.amenities))

function toggle(list: string[], value: string): string[] {
  return list.includes(value) ? list.filter((x) => x !== value) : [...list, value]
}

function AccountSlot() {
  const { data: session, isPending } = authClient.useSession()
  const user = session?.user
  if (isPending) return <span className="size-11" />
  if (user) return <AccountMenu contentClassName="site-theme font-sans" email={user.email} imageUrl={user.image} name={user.name} />
  return (
    <Link
      className="hover:bg-muted flex min-h-11 items-center rounded-full px-3.5 text-sm font-bold outline-none transition-colors focus-visible:ring-3 focus-visible:ring-ring/50"
      href="/sign-in"
    >
      Sign in
    </Link>
  )
}

function AreaChips({ area, onChange }: { area: string | null; onChange: (area: string | null) => void }) {
  const chip = (label: string, value: string | null) => (
    <button
      aria-pressed={area === value}
      className={cn(
        "min-h-11 shrink-0 rounded-full border px-4 text-sm font-semibold whitespace-nowrap transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50 max-md:px-3.5",
        area === value ? "bg-ink text-ink-foreground border-ink" : "bg-background text-foreground border-input hover:bg-muted",
      )}
      key={label}
      onClick={() => onChange(value)}
      type="button"
    >
      {label}
    </button>
  )
  return (
    <div className="flex gap-2 overflow-x-auto pb-1 max-md:px-4 max-md:pb-0.5">
      {chip("All areas", null)}
      {AREAS.map((a) => chip(a, a))}
    </div>
  )
}

function MarketplacePage() {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const filters = parseVenueFilters(new URLSearchParams(searchParams.toString()))
  const view = searchParams.get("view") === "map" ? "map" : "list"
  const page = Math.max(1, Number.parseInt(searchParams.get("page") ?? "1", 10) || 1)
  const [draftQuery, setDraftQuery] = useState(filters.query)
  const [syncedQuery, setSyncedQuery] = useState(filters.query)
  const [filtersOpen, setFiltersOpen] = useState(false)
  // Keep the search box in step when the URL changes outside this form (back/forward, clear).
  if (syncedQuery !== filters.query) {
    setSyncedQuery(filters.query)
    setDraftQuery(filters.query)
  }

  const results = filterVenues(SAMPLE_VENUES, filters)
  const pageCount = Math.ceil(results.length / PAGE_SIZE)
  const currentPage = Math.min(page, Math.max(1, pageCount))
  const visible = results.length > PAGE_SIZE ? results.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE) : results
  const hasFilters = filters.query !== "" || filters.area !== null || filters.types.length > 0 || filters.amenities.length > 0
  const count = results.length
  const venuesLabel = `${count} ${count === 1 ? "venue" : "venues"}`

  function navigate(next: VenueFilters, nextPage = 1, nextView = view) {
    const params = serializeVenueFilters(next)
    if (nextView === "map") params.set("view", "map")
    if (nextPage > 1) params.set("page", String(nextPage))
    const qs = params.toString()
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false })
  }

  function clearAll() {
    setDraftQuery("")
    navigate(EMPTY_VENUE_FILTERS)
  }

  const panelProps = {
    typeOptions: TYPE_OPTIONS,
    amenityOptions: AMENITY_OPTIONS,
    selectedTypes: filters.types,
    selectedAmenities: filters.amenities,
    onToggleType: (t: string) => navigate({ ...filters, types: toggle(filters.types, t) }),
    onToggleAmenity: (a: string) => navigate({ ...filters, amenities: toggle(filters.amenities, a) }),
  }
  const hasSidebar = TYPE_OPTIONS.length > 0 || AMENITY_OPTIONS.length > 0

  if (view === "map") {
    const pills: MapPill[] = [
      ...(filters.query ? [{ label: `“${filters.query}”`, onRemove: () => navigate({ ...filters, query: "" }) }] : []),
      ...(filters.area ? [{ label: filters.area, onRemove: () => navigate({ ...filters, area: null }) }] : []),
      ...filters.types.map((t) => ({ label: t, onRemove: () => navigate({ ...filters, types: toggle(filters.types, t) }) })),
      ...filters.amenities.map((a) => ({ label: a, onRemove: () => navigate({ ...filters, amenities: toggle(filters.amenities, a) }) })),
    ]
    const gridQuery = serializeVenueFilters(filters).toString()
    return <MapView gridHref={gridQuery ? `${pathname}?${gridQuery}` : pathname} pills={pills} venues={results} />
  }

  return (
    <div className="site-theme bg-background text-foreground min-h-svh font-sans">
      <header className="bg-background sticky top-0 z-30 border-b border-border md:static">
        <form
          className="mx-auto flex max-w-[1360px] items-center gap-2 px-4 py-3 md:h-[76px] md:gap-6 md:px-8 md:py-0"
          onSubmit={(e) => {
            e.preventDefault()
            navigate({ ...filters, query: draftQuery })
          }}
          role="search"
        >
          <Link aria-label="RallyHub home" className="rounded-md outline-none focus-visible:ring-3 focus-visible:ring-ring/50 max-md:hidden" href="/">
            <RallyHubLogo />
          </Link>
          <Link
            aria-label="Back to home"
            className="border-border flex size-11 shrink-0 items-center justify-center rounded-xl border outline-none focus-visible:ring-3 focus-visible:ring-ring/50 md:hidden"
            href="/"
          >
            <RiArrowLeftSLine className="size-6" />
          </Link>
          <div className="border-input flex max-w-[720px] min-w-0 flex-1 items-center rounded-full border p-1.5 max-md:min-h-[52px] max-md:px-4 max-md:py-0 max-md:shadow-md">
            <RiSearchLine aria-hidden="true" className="mr-2.5 size-[18px] shrink-0 md:hidden" />
            <label className="flex min-w-0 flex-1 flex-col px-4 py-0.5 text-[11px] font-bold text-muted-foreground max-md:p-0">
              <span className="max-md:sr-only">WHERE</span>
              <Input
                aria-label="Search venues or areas"
                className="text-foreground placeholder:text-foreground/70 h-auto min-w-0 rounded-none border-0 bg-transparent p-0 text-sm font-semibold shadow-none focus-visible:border-0 focus-visible:ring-0 max-md:font-bold dark:bg-transparent"
                onChange={(e) => setDraftQuery(e.target.value)}
                placeholder="Cebu City"
                type="search"
                value={draftQuery}
              />
              <span className="text-muted-foreground text-xs font-normal md:hidden">Any time</span>
            </label>
            <span aria-hidden="true" className="bg-border h-8 w-px max-md:hidden" />
            <div className="flex min-w-[140px] flex-col px-4 py-0.5 text-[11px] font-bold text-muted-foreground max-md:hidden">
              WHEN
              <span className="text-foreground text-sm font-semibold">Any time</span>
            </div>
            <button
              aria-label="Search"
              className="bg-coral text-coral-foreground flex size-11 shrink-0 items-center justify-center rounded-full outline-none focus-visible:ring-3 focus-visible:ring-ring/50 max-md:hidden"
              type="submit"
            >
              <RiSearchLine className="size-[18px]" />
            </button>
          </div>
          <div className="flex items-center gap-2 md:ml-auto">
            <Link
              className="hover:bg-muted rounded-full px-3.5 py-3 text-sm font-semibold outline-none transition-colors focus-visible:ring-3 focus-visible:ring-ring/50 max-md:hidden"
              href="/open-play"
            >
              Open Play
            </Link>
            <span className="max-md:hidden"><AccountSlot /></span>
            <Button
              aria-controls="mobile-filters"
              aria-expanded={filtersOpen}
              aria-label="Filters"
              className={cn("size-[52px] rounded-full md:hidden", filtersOpen && "bg-primary text-primary-foreground hover:bg-primary/90 aria-expanded:bg-primary aria-expanded:text-primary-foreground aria-expanded:hover:bg-primary/90 dark:bg-primary dark:hover:bg-primary/90 border-transparent")}
              onClick={() => setFiltersOpen((open) => !open)}
              size="icon"
              type="button"
              variant="outline"
            >
              <RiSoundModuleLine className="size-5" />
            </Button>
          </div>
        </form>
        <div className="md:hidden pb-3"><AreaChips area={filters.area} onChange={(area) => navigate({ ...filters, area })} /></div>
      </header>

      {filtersOpen ? (
        <section aria-label="Filters" className="bg-surface-soft border-border flex flex-col gap-5 border-b px-4 py-5 md:hidden" id="mobile-filters">
          <div className="flex items-center justify-between">
            <h2 className="font-heading text-[22px] font-extrabold">Filters</h2>
            <button className="text-primary min-h-11 px-3 text-sm font-bold outline-none focus-visible:underline" onClick={() => setFiltersOpen(false)} type="button">
              Done
            </button>
          </div>
          <FilterPanel layout="drawer" {...panelProps} />
          <div className="flex gap-2">
            <Button className="border-input bg-background min-h-[52px] flex-1 rounded-full text-[15px] font-bold" onClick={clearAll} type="button" variant="outline">
              Clear all
            </Button>
            <Button className="min-h-[52px] flex-[2] rounded-full text-[15px] font-bold" onClick={() => setFiltersOpen(false)} type="button">
              Show {venuesLabel}
            </Button>
          </div>
        </section>
      ) : null}

      <main className="mx-auto flex max-w-[1360px] flex-col gap-4 px-4 pt-4 md:px-8 md:pt-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="flex flex-col gap-1 max-md:order-2">
            <h1 className="font-heading text-2xl font-extrabold md:text-[40px] md:tracking-[-1px]">
              <span className="md:hidden">{venuesLabel}</span>
              <span className="max-md:hidden">Courts in Cebu City</span>
            </h1>
            <span className="text-muted-foreground text-[15px] max-md:hidden">{venuesLabel} · showing slots open today</span>
          </div>
          <nav aria-label="View" className="bg-muted grid w-full max-md:order-1 grid-cols-2 rounded-full p-1 text-sm md:flex md:w-auto md:grid-cols-none">
            {[
              { label: "Venues", href: null, current: view === "list" },
              { label: "Open Play", href: "/open-play", current: false },
              { label: "Map view", href: "map", current: false, desktopOnly: true },
            ].map((tab) => {
              const className = cn(
                "flex min-h-11 items-center justify-center rounded-full px-[18px] font-semibold outline-none transition-colors focus-visible:ring-3 focus-visible:ring-ring/50",
                tab.current ? "bg-background text-foreground font-bold shadow-sm" : "text-muted-foreground hover:text-foreground",
                tab.desktopOnly && "max-md:hidden",
              )
              if (tab.href === "/open-play") return <Link className={className} href="/open-play" key={tab.label}>{tab.label}</Link>
              return (
                <button
                  aria-current={tab.current ? "page" : undefined}
                  className={className}
                  key={tab.label}
                  onClick={() => navigate(filters, 1, tab.label === "Map view" ? "map" : "list")}
                  type="button"
                >
                  {tab.label}
                </button>
              )
            })}
          </nav>
        </div>
        <div className="max-md:hidden"><AreaChips area={filters.area} onChange={(area) => navigate({ ...filters, area })} /></div>
      </main>

      <div className="mx-auto flex max-w-[1360px] flex-wrap items-start gap-8 px-4 pt-4 pb-16 md:px-8 md:pt-6">
        <aside className="hidden max-w-[280px] flex-[1_1_240px] flex-col gap-7 md:flex">
          {hasSidebar ? <FilterPanel layout="sidebar" {...panelProps} /> : null}
          <SoloCard />
        </aside>

        <section className="flex min-w-0 flex-[999_1_640px] flex-col gap-5">
          {count > 0 ? (
            <>
              <div className="text-muted-foreground text-sm max-md:hidden">
                Showing <strong className="text-foreground">{venuesLabel}</strong>
                {hasFilters ? ` of ${SAMPLE_VENUES.length}` : null}
              </div>
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-[repeat(auto-fill,minmax(280px,1fr))] max-md:gap-4">
                {visible.map((venue) => <VenueGridCard key={venue.id} venue={venue} />)}
              </div>
              {pageCount > 1 ? (
                <nav aria-label="Pagination" className="flex justify-center gap-1.5 pt-4">
                  {Array.from({ length: pageCount }, (_, i) => i + 1).map((n) => (
                    <button
                      aria-current={n === currentPage ? "page" : undefined}
                      className={cn(
                        "flex h-11 min-w-11 items-center justify-center rounded-xl border font-semibold outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
                        n === currentPage ? "bg-ink text-ink-foreground border-ink font-bold" : "border-border hover:bg-muted",
                      )}
                      key={n}
                      onClick={() => navigate(filters, n)}
                      type="button"
                    >
                      {n}
                    </button>
                  ))}
                  {currentPage < pageCount ? (
                    <button className="border-border hover:bg-muted h-11 rounded-xl border px-4 font-semibold outline-none focus-visible:ring-3 focus-visible:ring-ring/50" onClick={() => navigate(filters, currentPage + 1)} type="button">
                      Next →
                    </button>
                  ) : null}
                </nav>
              ) : null}
            </>
          ) : (
            <Empty className="border border-dashed border-border">
              <EmptyHeader>
                <EmptyTitle className="font-heading font-extrabold">No venues match</EmptyTitle>
                <EmptyDescription>Try a different area or remove a filter.</EmptyDescription>
              </EmptyHeader>
              <EmptyContent>
                <Button className="min-h-11 rounded-full font-bold" onClick={clearAll} type="button">Clear filters</Button>
              </EmptyContent>
            </Empty>
          )}
          <div className="md:hidden"><SoloCard /></div>
        </section>
      </div>

      <div className="pointer-events-none sticky bottom-5 z-20 flex justify-center pb-5 md:hidden">
        <button
          className="bg-ink text-ink-foreground pointer-events-auto flex min-h-11 items-center gap-2 rounded-full px-[22px] py-3.5 text-[15px] font-bold shadow-xl outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
          onClick={() => navigate(filters, 1, "map")}
          type="button"
        >
          <RiMapLine className="size-[18px]" />
          Map
        </button>
      </div>

      <SiteFooter />
    </div>
  )
}

export { MarketplacePage }
