"use client"

import { useState } from "react"
import { usePathname, useRouter, useSearchParams } from "next/navigation"
import { ArrowRightIcon, SearchIcon } from "lucide-react"

import { Button } from "@workspace/ui/components/button"
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@workspace/ui/components/empty"
import { cn } from "@workspace/ui/lib/utils"

import { SiteFooter } from "@/components/site/shell/site-footer"
import { SiteHeader } from "@/components/site/shell/site-header"
import {
  EMPTY_VENUE_FILTERS,
  filterVenues,
  parseVenueFilters,
  serializeVenueFilters,
  type VenueFilters,
} from "@/lib/venues/filter-venues"
import { usePublicVenues } from "@/hooks/public/use-public-venues"
import { carryDayParam, parseDayParam } from "@/lib/booking/day-link"

import { SoloCard } from "./filter-panel"
import { VenueGridCard } from "./venue-grid-card"
import { VenueGridSkeleton } from "./venue-grid-skeleton"

const PAGE_SIZE = 12

type Sort = "rec" | "lo" | "hi" | "ct"

function AreaChips({
  area,
  areas,
  onChange,
}: {
  area: string | null
  areas: string[]
  onChange: (area: string | null) => void
}) {
  const chip = (label: string, value: string | null) => (
    <button
      aria-pressed={area === value}
      className={cn(
        "shrink-0 rounded-full border px-4 py-2.5 text-sm font-medium whitespace-nowrap transition-[transform,background-color,color] duration-300 outline-none hover:-translate-y-0.5 focus-visible:ring-3 focus-visible:ring-ring/50 motion-reduce:hover:translate-y-0",
        area === value
          ? "border-foreground bg-foreground text-background"
          : "border-border bg-card text-foreground"
      )}
      key={label}
      onClick={() => onChange(value)}
      type="button"
    >
      {label}
    </button>
  )
  return (
    <div
      aria-label="Area"
      className="-mx-1 -mt-1.5 flex gap-2 overflow-x-auto px-1 pt-1.5 pb-1.5 [scrollbar-width:none]"
      role="group"
    >
      {chip("All areas", null)}
      {areas.map((a) => chip(a, a))}
    </div>
  )
}

function MarketplacePage() {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const dates = searchParams.getAll("date")
  const date = parseDayParam(dates.length === 1 ? dates[0] : undefined)
  const filters = parseVenueFilters(
    new URLSearchParams(searchParams.toString())
  )
  const venuesQuery = usePublicVenues()
  const venues = venuesQuery.data?.venues ?? []
  const areas = [...new Set(venues.flatMap((v) => (v.city ? [v.city] : [])))]
  const page = Math.max(
    1,
    Number.parseInt(searchParams.get("page") ?? "1", 10) || 1
  )
  const [draftQuery, setDraftQuery] = useState(filters.query)
  const [syncedQuery, setSyncedQuery] = useState(filters.query)
  // Keep the search box in step when the URL changes outside this form (back/forward, clear).
  if (syncedQuery !== filters.query) {
    setSyncedQuery(filters.query)
    setDraftQuery(filters.query)
  }

  const [sort, setSort] = useState<Sort>("rec")
  const [maxPrice, setMaxPrice] = useState<number | null>(null)
  const rates = venues.flatMap((v) =>
    v.hourlyRate !== null ? [Number(v.hourlyRate)] : []
  )
  const rateMin = rates.length ? Math.floor(Math.min(...rates) / 10) * 10 : 0
  const rateMax = rates.length ? Math.ceil(Math.max(...rates) / 10) * 10 : 0
  const priceCap = maxPrice ?? rateMax
  const results = filterVenues(venues, filters)
    .filter((v) => v.hourlyRate === null || Number(v.hourlyRate) <= priceCap)
    .sort((a, b) => {
      if (sort === "lo")
        return (
          Number(a.hourlyRate ?? Infinity) - Number(b.hourlyRate ?? Infinity)
        )
      if (sort === "hi")
        return Number(b.hourlyRate ?? -1) - Number(a.hourlyRate ?? -1)
      if (sort === "ct") return b.courtCount - a.courtCount
      return 0
    })
  const pageCount = Math.ceil(results.length / PAGE_SIZE)
  const currentPage = Math.min(page, Math.max(1, pageCount))
  const visible =
    results.length > PAGE_SIZE
      ? results.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE)
      : results
  const hasFilters =
    filters.query !== "" || filters.area !== null || priceCap < rateMax
  const count = results.length
  const venuesLabel = `${count} ${count === 1 ? "venue" : "venues"}`

  function navigate(next: VenueFilters, nextPage = 1) {
    const params = carryDayParam(serializeVenueFilters(next), date)
    if (nextPage > 1) params.set("page", String(nextPage))
    const qs = params.toString()
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false })
  }

  function clearAll() {
    setDraftQuery("")
    setMaxPrice(null)
    navigate(EMPTY_VENUE_FILTERS)
  }

  return (
    <div className="site-theme min-h-svh bg-background font-sans text-foreground">
      <SiteHeader
        announcement={{
          text: "Short a player? Share an Open Play link and fill the game",
          shortText: "Short a player? Try Open Play",
          href: "/open-play",
        }}
      />

      <main className="mx-auto max-w-[1280px] px-4 pb-16 md:px-8">
        <div className="rh-fade pt-10 md:pt-14">
          <h1 className="font-heading text-[clamp(38px,5.6vw,64px)] leading-[1.08] font-bold tracking-[-0.03em]">
            Find your court
          </h1>
          <p className="mt-3 max-w-[52ch] text-[17px] text-muted-foreground">
            Compare courts, check what&apos;s open and book with one RallyHub
            account.
          </p>
          <form
            className="mt-7 flex max-w-[620px] items-center gap-2.5 rounded-full border border-border bg-card py-1.5 pr-1.5 pl-5 transition-shadow duration-300 focus-within:ring-4 focus-within:ring-ring/30"
            onSubmit={(e) => {
              e.preventDefault()
              navigate({ ...filters, query: draftQuery })
            }}
            role="search"
          >
            <SearchIcon
              aria-hidden="true"
              className="size-5 shrink-0 text-muted-foreground"
            />
            <input
              aria-label="Search venues or areas"
              className="min-w-0 flex-1 bg-transparent py-3 text-base font-medium outline-none placeholder:text-muted-foreground"
              onChange={(e) => setDraftQuery(e.target.value)}
              placeholder="Search by venue name or area"
              type="search"
              value={draftQuery}
            />
            <button
              className="min-h-11 shrink-0 rounded-full bg-primary px-5 text-[15px] font-semibold text-primary-foreground transition-colors outline-none hover:bg-primary/90 focus-visible:ring-3 focus-visible:ring-ring/50"
              type="submit"
            >
              Search
            </button>
          </form>
        </div>

        <div className="mt-[18px]">
          <AreaChips
            area={filters.area}
            areas={areas}
            onChange={(area) => navigate({ ...filters, area })}
          />
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-4 border-y border-border py-4">
          <p aria-live="polite" className="text-sm text-muted-foreground">
            <strong className="text-foreground">{venuesLabel}</strong>
            {hasFilters ? ` of ${venues.length}` : null}
            {" · showing slots open today"}
          </p>
          <div className="flex flex-wrap items-center gap-4">
            {rateMax > rateMin ? (
              <label className="flex items-center gap-3 text-sm font-medium">
                Max price
                <input
                  className="w-32 accent-primary"
                  max={rateMax}
                  min={rateMin}
                  onChange={(e) => setMaxPrice(Number(e.target.value))}
                  step={10}
                  type="range"
                  value={priceCap}
                />
                <output className="min-w-12 text-right tabular-nums">
                  ₱{priceCap}
                </output>
              </label>
            ) : null}
            <select
              aria-label="Sort"
              className="rounded-full border border-border bg-card px-4 py-2.5 text-sm font-medium outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
              onChange={(e) => setSort(e.target.value as Sort)}
              value={sort}
            >
              <option value="rec">Recommended</option>
              <option value="lo">Price: low to high</option>
              <option value="hi">Price: high to low</option>
              <option value="ct">Most courts</option>
            </select>
          </div>
        </div>

        <section className="mt-8 flex min-w-0 flex-col gap-5">
          {venuesQuery.isPending ? (
            <VenueGridSkeleton
              className="grid grid-cols-1 gap-5 sm:grid-cols-[repeat(auto-fill,minmax(300px,1fr))]"
              count={6}
            />
          ) : venuesQuery.isError ? (
            <div role="alert" className="flex flex-col items-start gap-3">
              <p>Couldn&apos;t load venues.</p>
              <Button onClick={() => venuesQuery.refetch()} variant="outline">
                Try again
              </Button>
            </div>
          ) : count > 0 ? (
            <>
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-[repeat(auto-fill,minmax(300px,1fr))]">
                {visible.map((venue) => (
                  <VenueGridCard date={date} key={venue.id} venue={venue} />
                ))}
              </div>
              {pageCount > 1 ? (
                <nav
                  aria-label="Pagination"
                  className="flex justify-center gap-1.5 pt-4"
                >
                  {Array.from({ length: pageCount }, (_, i) => i + 1).map(
                    (n) => (
                      <button
                        aria-current={n === currentPage ? "page" : undefined}
                        className={cn(
                          "flex h-11 min-w-11 items-center justify-center rounded-xl border font-medium outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
                          n === currentPage
                            ? "border-ink bg-ink font-semibold text-ink-foreground"
                            : "border-border hover:bg-muted"
                        )}
                        key={n}
                        onClick={() => navigate(filters, n)}
                        type="button"
                      >
                        {n}
                      </button>
                    )
                  )}
                  {currentPage < pageCount ? (
                    <button
                      className="h-11 rounded-xl border border-border px-4 font-medium outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50"
                      onClick={() => navigate(filters, currentPage + 1)}
                      type="button"
                    >
                      Next{" "}
                      <ArrowRightIcon
                        aria-hidden="true"
                        className="inline size-4 align-[-0.15em]"
                      />
                    </button>
                  ) : null}
                </nav>
              ) : null}
            </>
          ) : (
            <Empty className="border border-dashed border-border">
              <EmptyHeader>
                <EmptyTitle className="font-heading font-semibold">
                  No venues match
                </EmptyTitle>
                <EmptyDescription>
                  Try a different area or remove a filter.
                </EmptyDescription>
              </EmptyHeader>
              <EmptyContent>
                <Button
                  className="min-h-11 rounded-full font-semibold"
                  onClick={clearAll}
                  type="button"
                >
                  Clear filters
                </Button>
              </EmptyContent>
            </Empty>
          )}
          <div className="mt-6 max-w-[420px]">
            <SoloCard />
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  )
}

export { MarketplacePage }
