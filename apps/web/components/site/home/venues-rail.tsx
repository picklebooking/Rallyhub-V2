"use client"

import Link from "next/link"

import { VenueGridCard } from "@/components/site/venues/venue-grid-card"
import { Button } from "@workspace/ui/components/button"
import { usePublicVenues } from "@/hooks/public/use-public-venues"

function VenuesRail() {
  const venues = usePublicVenues()
  return (
    <section className="flex flex-col gap-4 pt-10 md:mx-auto md:max-w-[1280px] md:gap-8 md:px-8 md:pt-24 md:pb-8">
      <div className="flex items-end justify-between gap-4 px-4 md:flex-wrap md:px-0">
        <h2 className="font-heading text-[30px] leading-none font-extrabold tracking-[-1px] md:text-[52px] md:tracking-[-1.5px]">
          Find your next court
        </h2>
        <Link
          className="py-2 text-sm font-bold text-primary outline-none focus-visible:ring-3 focus-visible:ring-ring/50 md:py-3 md:text-[15px] md:text-foreground"
          href="/venues"
        >
          <span className="md:hidden">All&nbsp;→</span>
          <span className="hidden md:inline">Browse all venues →</span>
        </Link>
      </div>
      <div className="flex snap-x snap-mandatory scroll-px-4 gap-3 overflow-x-auto px-4 pb-1 md:grid md:grid-cols-[repeat(auto-fit,minmax(300px,1fr))] md:gap-5 md:overflow-visible md:px-0 md:pb-0">
        {venues.isPending ? (
          <p role="status">Loading venues…</p>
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
          venues.data.venues.slice(0, 3).map((venue) => (
            <div
              className="w-[280px] shrink-0 snap-start md:w-auto"
              key={venue.id}
            >
              <VenueGridCard venue={venue} />
            </div>
          ))
        )}
      </div>
    </section>
  )
}

export { VenuesRail }
