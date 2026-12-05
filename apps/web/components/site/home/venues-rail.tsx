"use client"

import { useEffect } from "react"
import Link from "next/link"
import { ArrowRightIcon, ClockIcon, MapPinIcon } from "lucide-react"

import { Button } from "@workspace/ui/components/button"
import { cn } from "@workspace/ui/lib/utils"

import { VenueGridCard } from "@/components/site/venues/venue-grid-card"
import { VenueGridSkeleton } from "@/components/site/venues/venue-grid-skeleton"
import { usePublicVenues } from "@/hooks/public/use-public-venues"

import {
  VenueChip,
  VenueTicketFoot,
  VenueTimes,
} from "@/components/site/cards/venue-ticket"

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

/** Sample venue on the same ticket shell as `VenueGridCard`; links to the booking preview. */
function SampleVenueCard({ venue }: { venue: SampleVenue }) {
  return (
    <Link className="rh-ticket group" href="#book">
      <div className="relative p-2 pb-0">
        <div className="relative h-[190px] overflow-hidden rounded-2xl md:h-[210px]">
          <CourtArt tone={venue.tone} />
        </div>
        <VenueChip>{venue.tags.join(" · ")}</VenueChip>
      </div>
      <div className="grid content-start gap-3 px-[18px] pt-3.5 pb-4">
        <div className="grid gap-1">
          <h3 className="font-heading text-lg leading-tight font-bold tracking-[-0.01em] group-hover:text-primary md:text-xl">
            {venue.name}
          </h3>
          <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
            <MapPinIcon aria-hidden="true" className="size-4 shrink-0" />
            {venue.city} · {venue.courts} courts
          </p>
          <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
            <ClockIcon aria-hidden="true" className="size-4 shrink-0" />
            {venue.hours}
          </p>
        </div>
        <div className="grid gap-1.5">
          <span className="text-[13px] font-semibold text-muted-foreground">
            Open tonight
          </span>
          <VenueTimes times={venue.tonight.map(formatHour)} />
        </div>
      </div>
      <VenueTicketFoot action="Book now" price={`₱${venue.fromPrice}`} />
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
              className={cn(RAIL_CLASS, "-mt-2 pt-3 pb-6")}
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
            <div className="grid justify-items-start gap-3 rounded-3xl border border-border bg-card p-6">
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
              className={cn(RAIL_CLASS, "-mt-2 pt-3 pb-6")}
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
