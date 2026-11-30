"use client"

import Link from "next/link"
import { RiArrowRightLine } from "@remixicon/react"

import { Button } from "@workspace/ui/components/button"

import { VenueGridCard } from "@/components/site/venues/venue-grid-card"
import { VenueGridSkeleton } from "@/components/site/venues/venue-grid-skeleton"
import { usePublicVenues } from "@/hooks/public/use-public-venues"

function VenuesRail() {
  const venues = usePublicVenues()
  return (
    <section className="mx-auto max-w-[1280px] px-4 pt-20 md:px-8 md:pt-28">
      <div className="mb-9 flex flex-wrap items-end justify-between gap-6">
        <h2 className="max-w-[16ch] font-heading text-[clamp(30px,4.2vw,48px)] leading-[1.1] font-bold tracking-[-0.03em] text-balance">
          Venues players come back to
        </h2>
        <p className="max-w-[44ch] text-muted-foreground">
          Every venue shows its real opening hours and booking rules before you
          pay.
        </p>
      </div>
      {venues.isPending ? (
        <VenueGridSkeleton count={3} />
      ) : venues.isError ? (
        <div role="alert">
          <p>Couldn&apos;t load venues.</p>
          <Button onClick={() => venues.refetch()} variant="outline">
            Try again
          </Button>
        </div>
      ) : venues.data.venues.length === 0 ? (
        <p className="text-muted-foreground">No venues available yet.</p>
      ) : (
        <div className="grid [grid-template-columns:repeat(auto-fill,minmax(300px,1fr))] gap-5">
          {venues.data.venues.slice(0, 6).map((venue) => (
            <VenueGridCard key={venue.id} venue={venue} />
          ))}
        </div>
      )}
      <div className="mt-9 flex justify-center">
        <Link
          className="group inline-flex min-h-11 items-center gap-2 rounded-full border border-border px-6 text-[15px] font-semibold transition-colors outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50"
          href="/venues"
        >
          See all courts
          <RiArrowRightLine className="size-4 transition-transform duration-300 group-hover:translate-x-1" />
        </Link>
      </div>
    </section>
  )
}

export { VenuesRail }
