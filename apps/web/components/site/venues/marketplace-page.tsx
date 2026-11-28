"use client"

import { useState } from "react"
import Link from "next/link"
import { usePathname, useRouter, useSearchParams } from "next/navigation"
import { RiArrowLeftSLine, RiSearchLine } from "@remixicon/react"

import { Button } from "@workspace/ui/components/button"
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@workspace/ui/components/empty"
import { Input } from "@workspace/ui/components/input"
import { cn } from "@workspace/ui/lib/utils"

import { AccountMenu } from "@/components/auth/account-menu"
import { RallyHubLogo } from "@/components/site/shell/logo"
import { SiteFooter } from "@/components/site/shell/site-footer"
import { authClient } from "@/lib/auth/auth-client"
import {
  EMPTY_VENUE_FILTERS,
  filterVenues,
  parseVenueFilters,
  serializeVenueFilters,
  type VenueFilters,
} from "@/lib/venues/filter-venues"
import { usePublicVenues } from "@/hooks/public/use-public-venues"

import { SoloCard } from "./filter-panel"
import { VenueGridCard } from "./venue-grid-card"

const PAGE_SIZE = 12

function AccountSlot() {
  const { data: session, isPending } = authClient.useSession()
  const user = session?.user
  if (isPending) return <span className="size-11" />
  if (user)
    return (
      <AccountMenu
        contentClassName="site-theme font-sans"
        email={user.email}
        imageUrl={user.image}
        name={user.name}
      />
    )
  return (
    <Link
      className="flex min-h-11 items-center rounded-full px-3.5 text-sm font-bold transition-colors outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50"
      href="/sign-in"
    >
      Sign in
    </Link>
  )
}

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
        "min-h-11 shrink-0 rounded-full border px-4 text-sm font-semibold whitespace-nowrap transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50 max-md:px-3.5",
        area === value
          ? "border-ink bg-ink text-ink-foreground"
          : "border-input bg-background text-foreground hover:bg-muted"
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
      {areas.map((a) => chip(a, a))}
    </div>
  )
}

function MarketplacePage() {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()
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

  const results = filterVenues(venues, filters)
  const pageCount = Math.ceil(results.length / PAGE_SIZE)
  const currentPage = Math.min(page, Math.max(1, pageCount))
  const visible =
    results.length > PAGE_SIZE
      ? results.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE)
      : results
  const hasFilters = filters.query !== "" || filters.area !== null
  const count = results.length
  const venuesLabel = `${count} ${count === 1 ? "venue" : "venues"}`

  function navigate(next: VenueFilters, nextPage = 1) {
    const params = serializeVenueFilters(next)
    if (nextPage > 1) params.set("page", String(nextPage))
    const qs = params.toString()
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false })
  }

  function clearAll() {
    setDraftQuery("")
    navigate(EMPTY_VENUE_FILTERS)
  }

  return (
    <div className="site-theme min-h-svh bg-background font-sans text-foreground">
      <header className="sticky top-0 z-30 border-b border-border bg-background md:static">
        <form
          className="mx-auto flex max-w-[1360px] items-center gap-2 px-4 py-3 md:h-[76px] md:gap-6 md:px-8 md:py-0"
          onSubmit={(e) => {
            e.preventDefault()
            navigate({ ...filters, query: draftQuery })
          }}
          role="search"
        >
          <Link
            aria-label="RallyHub home"
            className="rounded-md outline-none focus-visible:ring-3 focus-visible:ring-ring/50 max-md:hidden"
            href="/"
          >
            <RallyHubLogo />
          </Link>
          <Link
            aria-label="Back to home"
            className="flex size-11 shrink-0 items-center justify-center rounded-xl border border-border outline-none focus-visible:ring-3 focus-visible:ring-ring/50 md:hidden"
            href="/"
          >
            <RiArrowLeftSLine className="size-6" />
          </Link>
          <div className="flex max-w-[720px] min-w-0 flex-1 items-center rounded-full border border-input p-1.5 max-md:min-h-[52px] max-md:px-4 max-md:py-0 max-md:shadow-md">
            <RiSearchLine
              aria-hidden="true"
              className="mr-2.5 size-[18px] shrink-0 md:hidden"
            />
            <label className="flex min-w-0 flex-1 flex-col px-4 py-0.5 text-[11px] font-bold text-muted-foreground max-md:p-0">
              <span className="max-md:sr-only">WHERE</span>
              <Input
                aria-label="Search venues or areas"
                className="h-auto min-w-0 rounded-none border-0 bg-transparent p-0 text-sm font-semibold text-foreground shadow-none placeholder:text-foreground/70 focus-visible:border-0 focus-visible:ring-0 max-md:font-bold dark:bg-transparent"
                onChange={(e) => setDraftQuery(e.target.value)}
                placeholder="Search venues or cities"
                type="search"
                value={draftQuery}
              />
              <span className="text-xs font-normal text-muted-foreground md:hidden">
                Any time
              </span>
            </label>
            <span
              aria-hidden="true"
              className="h-8 w-px bg-border max-md:hidden"
            />
            <div className="flex min-w-[140px] flex-col px-4 py-0.5 text-[11px] font-bold text-muted-foreground max-md:hidden">
              WHEN
              <span className="text-sm font-semibold text-foreground">
                Any time
              </span>
            </div>
            <button
              aria-label="Search"
              className="flex size-11 shrink-0 items-center justify-center rounded-full bg-coral text-coral-foreground outline-none focus-visible:ring-3 focus-visible:ring-ring/50 max-md:hidden"
              type="submit"
            >
              <RiSearchLine className="size-[18px]" />
            </button>
          </div>
          <div className="flex items-center gap-2 md:ml-auto">
            <Link
              className="rounded-full px-3.5 py-3 text-sm font-semibold transition-colors outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 max-md:hidden"
              href="/open-play"
            >
              Open Play
            </Link>
            <span className="max-md:hidden">
              <AccountSlot />
            </span>
          </div>
        </form>
        <div className="pb-3 md:hidden">
          <AreaChips
            areas={areas}
            area={filters.area}
            onChange={(area) => navigate({ ...filters, area })}
          />
        </div>
      </header>

      <main className="mx-auto flex max-w-[1360px] flex-col gap-4 px-4 pt-4 md:px-8 md:pt-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="flex flex-col gap-1 max-md:order-2">
            <h1 className="font-heading text-2xl font-extrabold md:text-[40px] md:tracking-[-1px]">
              <span className="md:hidden">{venuesLabel}</span>
              <span className="max-md:hidden">Find a court</span>
            </h1>
            <span className="text-[15px] text-muted-foreground max-md:hidden">
              {venuesLabel} · showing slots open today
            </span>
          </div>
          <nav
            aria-label="View"
            className="grid w-full grid-cols-2 rounded-full bg-muted p-1 text-sm max-md:order-1 md:flex md:w-auto md:grid-cols-none"
          >
            {[
              { label: "Venues", href: null, current: true },
              { label: "Open Play", href: "/open-play", current: false },
            ].map((tab) => {
              const className = cn(
                "flex min-h-11 items-center justify-center rounded-full px-[18px] font-semibold transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
                tab.current
                  ? "bg-background font-bold text-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              )
              if (tab.href === "/open-play")
                return (
                  <Link className={className} href="/open-play" key={tab.label}>
                    {tab.label}
                  </Link>
                )
              return (
                <button
                  aria-current={tab.current ? "page" : undefined}
                  className={className}
                  key={tab.label}
                  onClick={() => navigate(filters)}
                  type="button"
                >
                  {tab.label}
                </button>
              )
            })}
          </nav>
        </div>
        <div className="max-md:hidden">
          <AreaChips
            areas={areas}
            area={filters.area}
            onChange={(area) => navigate({ ...filters, area })}
          />
        </div>
      </main>

      <div className="mx-auto flex max-w-[1360px] flex-wrap items-start gap-8 px-4 pt-4 pb-16 md:px-8 md:pt-6">
        <aside className="hidden max-w-[280px] flex-[1_1_240px] flex-col gap-7 md:flex">
          <SoloCard />
        </aside>

        <section className="flex min-w-0 flex-[999_1_640px] flex-col gap-5">
          {venuesQuery.isPending ? (
            <p role="status">Loading venues…</p>
          ) : venuesQuery.isError ? (
            <div role="alert" className="flex flex-col items-start gap-3">
              <p>Couldn&apos;t load venues.</p>
              <Button onClick={() => venuesQuery.refetch()} variant="outline">
                Try again
              </Button>
            </div>
          ) : count > 0 ? (
            <>
              <div className="text-sm text-muted-foreground max-md:hidden">
                Showing{" "}
                <strong className="text-foreground">{venuesLabel}</strong>
                {hasFilters ? ` of ${venues.length}` : null}
              </div>
              <div className="grid grid-cols-1 gap-5 max-md:gap-4 sm:grid-cols-[repeat(auto-fill,minmax(280px,1fr))]">
                {visible.map((venue) => (
                  <VenueGridCard key={venue.id} venue={venue} />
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
                          "flex h-11 min-w-11 items-center justify-center rounded-xl border font-semibold outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
                          n === currentPage
                            ? "border-ink bg-ink font-bold text-ink-foreground"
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
                      className="h-11 rounded-xl border border-border px-4 font-semibold outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50"
                      onClick={() => navigate(filters, currentPage + 1)}
                      type="button"
                    >
                      Next →
                    </button>
                  ) : null}
                </nav>
              ) : null}
            </>
          ) : (
            <Empty className="border border-dashed border-border">
              <EmptyHeader>
                <EmptyTitle className="font-heading font-extrabold">
                  No venues match
                </EmptyTitle>
                <EmptyDescription>
                  Try a different area or remove a filter.
                </EmptyDescription>
              </EmptyHeader>
              <EmptyContent>
                <Button
                  className="min-h-11 rounded-full font-bold"
                  onClick={clearAll}
                  type="button"
                >
                  Clear filters
                </Button>
              </EmptyContent>
            </Empty>
          )}
          <div className="md:hidden">
            <SoloCard />
          </div>
        </section>
      </div>

      <SiteFooter />
    </div>
  )
}

export { MarketplacePage }
