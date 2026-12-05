"use client"

import { useEffect } from "react"
import Link from "next/link"
import { ArrowRightIcon, ClockIcon, MapPinIcon } from "lucide-react"

import { Button } from "@workspace/ui/components/button"

import { VenueGridCard } from "@/components/site/venues/venue-grid-card"
import { VenueGridSkeleton } from "@/components/site/venues/venue-grid-skeleton"
import { usePublicVenues } from "@/hooks/public/use-public-venues"

import { useHomeFilters } from "./home-filter-context"
import { SampleTag } from "./sample-tag"
import { SectionDecor } from "./section-decor"
import { formatHour, type SampleVenue } from "./sample-venues"
import { Reveal } from "./reveal"
import { RAIL_CLASS, RailButtons, useSnapRail } from "./snap-rail"

const TONE_FILL = {
  1: "fill-court-1",
  2: "fill-court-2",
  3: "fill-court-3",
  4: "fill-court-4",
  5: "fill-court-5",
} as const

function CourtArt({ tone }: { tone: SampleVenue["tone"] }) {
  return (
    <svg
      aria-hidden="true"
      className="absolute inset-0 size-full"
      preserveAspectRatio="xMidYMid slice"
      viewBox="0 0 440 248"
    >
      <rect className={TONE_FILL[tone]} height="248" width="440" />
      <rect className="fill-ink-band/20" height="248" width="440" />
      <g
        className="stroke-hero-foreground/85"
        fill="none"
        strokeWidth="3"
        transform="translate(0 24)"
      >
        <rect height="180" rx="4" width="420" x="10" y="10" />
        <path d="M220 10v180M10 100h420M115 10v180M325 10v180" />
      </g>
      <circle className="fill-ball" cx="330" cy="80" r="9" />
    </svg>
  )
}

function SampleVenueCard({ venue }: { venue: SampleVenue }) {
  return (
    <Link
      className="grid overflow-hidden rounded-[20px] border border-border bg-card text-card-foreground transition-colors outline-none hover:border-primary focus-visible:ring-3 focus-visible:ring-ring/50 motion-reduce:transition-none"
      href="#book"
    >
      <div className="relative aspect-video">
        <CourtArt tone={venue.tone} />
        <span className="absolute top-3 left-3 rounded-full bg-card px-2.5 py-1 text-[13px] font-semibold text-card-foreground">
          {venue.tags.join(" · ")}
        </span>
      </div>
      <div className="grid gap-2 p-4">
        <h3 className="text-lg leading-snug font-semibold">{venue.name}</h3>
        <p className="flex items-center gap-1.5 text-base text-muted-foreground">
          <MapPinIcon aria-hidden="true" className="size-4 shrink-0" />
          {venue.city} · {venue.courts} courts
        </p>
        <p className="flex items-center gap-1.5 text-base text-muted-foreground">
          <ClockIcon aria-hidden="true" className="size-4 shrink-0" />
          {venue.hours}
        </p>
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-sm font-medium text-muted-foreground">
            Open tonight
          </span>
          {venue.tonight.map((hour) => (
            <span
              className="rounded-[10px] bg-blue-soft px-2.5 py-1.5 text-sm font-semibold whitespace-nowrap text-blue-soft-foreground"
              key={hour}
            >
              {formatHour(hour)}
            </span>
          ))}
        </div>
        <p className="text-base">
          From <span className="font-bold">₱{venue.fromPrice} / hour</span>
        </p>
      </div>
    </Link>
  )
}

/** Snap rail of venues: real venues when there are any, otherwise labeled samples filtered by the hero chips. */
function VenuesRail() {
  const venues = usePublicVenues()
  const { matchingVenues, clearFilters, activeFilters, setVenuesAreSample } =
    useHomeFilters()
  const real = venues.data?.venues ?? []
  const useReal = real.length > 0
  const sample = !venues.isPending && !venues.isError && !useReal
  // Hero filter chips only apply to sample venues, so they show only in sample mode.
  useEffect(() => {
    setVenuesAreSample(sample)
    return () => setVenuesAreSample(false)
  }, [sample, setVenuesAreSample])
  const showSkeleton = venues.isPending
  const count = useReal ? Math.min(real.length, 6) : matchingVenues.length
  const { railRef, canPrev, canNext, update, scrollRail, onKeyDown } =
    useSnapRail([count, showSkeleton, sample])

  return (
    <section
      aria-labelledby="venues-heading"
      className="relative isolate overflow-x-clip"
      id="venues"
    >
      <SectionDecor zone="venues" />
      <div className="relative mx-auto max-w-[1280px] px-4 pt-14 md:px-8 md:pt-24">
        <Reveal className="mb-7 flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
          <div>
            <h2
              className="max-w-[16ch] font-heading text-[clamp(30px,4.2vw,48px)] leading-[1.1] font-bold tracking-[-0.03em] text-balance"
              id="venues-heading"
            >
              Venues on RallyHub
            </h2>
            <p className="mt-2.5 max-w-[44ch] text-base text-muted-foreground">
              Every venue shows its real opening hours and booking rules before
              you book.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            {sample ? <SampleTag>Sample venues</SampleTag> : null}
            {count > 0 ? (
              <RailButtons
                canNext={canNext}
                canPrev={canPrev}
                label="venues"
                onScroll={scrollRail}
              />
            ) : null}
          </div>
        </Reveal>
        <Reveal variant="fade">
          {venues.isError ? (
            <div className="grid justify-items-start gap-3" role="alert">
              <p className="text-base">Couldn&apos;t load venues.</p>
              <Button
                className="min-h-11"
                onClick={() => venues.refetch()}
                variant="outline"
              >
                Try again
              </Button>
            </div>
          ) : showSkeleton ? (
            <VenueGridSkeleton count={3} />
          ) : useReal ? (
            <div
              aria-label="Venues"
              className={RAIL_CLASS}
              onKeyDown={onKeyDown}
              onScroll={update}
              ref={railRef}
              role="region"
              tabIndex={0}
            >
              {real.slice(0, 6).map((venue) => (
                <VenueGridCard key={venue.id} venue={venue} />
              ))}
            </div>
          ) : matchingVenues.length === 0 ? (
            <div className="grid justify-items-start gap-3 rounded-[20px] border border-border bg-card p-6">
              <p className="text-base">
                No sample venues match these filters
                {activeFilters.length > 0
                  ? `: ${activeFilters.join(", ")}`
                  : ""}
                .
              </p>
              <Button
                className="min-h-11 rounded-full px-6"
                onClick={clearFilters}
                type="button"
                variant="outline"
              >
                Clear filters
              </Button>
            </div>
          ) : (
            <div
              aria-label="Sample venues"
              className={RAIL_CLASS}
              onKeyDown={onKeyDown}
              onScroll={update}
              ref={railRef}
              role="region"
              tabIndex={0}
            >
              {matchingVenues.map((venue) => (
                <SampleVenueCard key={venue.name} venue={venue} />
              ))}
            </div>
          )}
          <Button
            asChild
            className="mt-3 min-h-11 rounded-full px-6 text-[15px]"
            variant="outline"
          >
            <Link href="/venues">
              See all courts
              <ArrowRightIcon aria-hidden="true" className="size-4" />
            </Link>
          </Button>
        </Reveal>
      </div>
    </section>
  )
}

export { VenuesRail }
