"use client"
import Link from "next/link"
import { ArrowUpRightIcon } from "lucide-react"
import type { PublicVenueListItem } from "@workspace/shared"
import { cn } from "@workspace/ui/lib/utils"
import { VenueCover } from "@/components/site/venue/venue-cover"
import { formatPrice } from "@/lib/booking/money"

function VenueGridCard({ venue }: { venue: PublicVenueListItem }) {
  return (
    <Link
      className="group flex flex-col overflow-hidden rounded-3xl border border-border bg-card transition-transform duration-300 ease-out outline-none hover:-translate-y-1 focus-visible:ring-3 focus-visible:ring-ring/50 motion-reduce:transition-none"
      href={`/venues/${venue.slug}`}
    >
      <div className="relative p-2 pb-0">
        <VenueCover
          className="h-[190px] rounded-2xl md:h-[210px]"
          src={venue.coverImage}
          name={venue.name}
          variant="grid"
        />
        <span className="absolute top-5 left-5 rounded-full border border-border bg-card px-3 py-1.5 text-xs font-semibold text-foreground shadow-sm">
          {!venue.bookingReady
            ? "Booking unavailable"
            : `${venue.todayAvailability.openSlotCount} open today`}
        </span>
      </div>
      <div className="flex flex-col gap-3 p-4 pt-3 md:p-5 md:pt-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <span className="font-heading text-lg leading-tight font-bold group-hover:text-primary md:text-xl">
              {venue.name}
            </span>
            <p className="mt-1 text-sm text-muted-foreground">
              {[venue.city, `${venue.courtCount} courts`]
                .filter(Boolean)
                .join(" · ")}
            </p>
          </div>
          {venue.hourlyRate !== null ? (
            <span className="shrink-0 text-right text-sm font-semibold whitespace-nowrap">
              <span className="block text-xs font-normal text-muted-foreground">
                Starts from
              </span>
              {formatPrice(venue.hourlyRate)}
              <span className="font-normal text-muted-foreground">/hr</span>
            </span>
          ) : null}
        </div>
        {venue.bookingReady ? (
          <div className="flex gap-1.5 overflow-x-auto md:flex-wrap">
            {venue.todayAvailability.starts.map((start) => (
              <span
                className="shrink-0 rounded-full bg-blue-soft px-3 py-1.5 text-[13px] font-semibold text-blue-soft-foreground"
                key={start}
              >
                {new Intl.DateTimeFormat("en-PH", {
                  timeZone: venue.timezone,
                  hour: "numeric",
                  minute: "2-digit",
                }).format(new Date(start))}
              </span>
            ))}
            {venue.todayAvailability.starts.length === 0 ? (
              <span className="text-sm text-muted-foreground">
                No open slots today
              </span>
            ) : null}
          </div>
        ) : null}
        <div className="mt-1 flex items-center justify-between gap-3 border-t border-border pt-3">
          <span className="min-w-0 text-sm text-muted-foreground">
            {venue.bookingReady
              ? "Choose a time that works"
              : "Booking unavailable"}
          </span>
          <span
            className={cn(
              "inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-full px-5 text-sm font-semibold whitespace-nowrap transition-colors motion-reduce:transition-none",
              venue.bookingReady
                ? "bg-primary text-primary-foreground group-hover:bg-primary/90"
                : "border border-border group-hover:border-primary group-hover:bg-primary group-hover:text-primary-foreground"
            )}
          >
            {venue.bookingReady ? "Book now" : "View venue"}
            <ArrowUpRightIcon aria-hidden="true" className="size-4" />
          </span>
        </div>
      </div>
    </Link>
  )
}
export { VenueGridCard }
