"use client"
import Link from "next/link"
import type { PublicVenueListItem } from "@workspace/shared"
import { VenueCover } from "@/components/site/venue/venue-cover"
import { formatPrice } from "@/lib/booking/money"

function VenueGridCard({ venue }: { venue: PublicVenueListItem }) {
  return (
    <Link
      className="group flex flex-col gap-3 rounded-[22px] outline-none focus-visible:ring-3 focus-visible:ring-ring/50 max-md:gap-2.5"
      href={`/venues/${venue.slug}`}
    >
      <div className="relative">
        <VenueCover
          className="h-[190px] rounded-[22px] md:h-[210px]"
          src={venue.coverImage}
          name={venue.name}
          variant="grid"
        />
        <span className="absolute top-3 left-3 rounded-full bg-background px-2.5 py-1.5 text-xs font-bold text-foreground">
          {!venue.bookingReady
            ? "Booking unavailable"
            : `${venue.todayAvailability.openSlotCount} open today`}
        </span>
      </div>
      <div className="flex justify-between gap-2 px-0.5 md:px-1">
        <span className="font-heading text-[19px] leading-tight font-extrabold group-hover:underline">
          {venue.name}
        </span>
        {venue.hourlyRate !== null ? (
          <span className="text-sm font-bold whitespace-nowrap">
            {formatPrice(venue.hourlyRate)}
            <span className="font-medium text-muted-foreground">/hr</span>
          </span>
        ) : null}
      </div>
      <span className="-mt-1.5 px-0.5 text-[13px] text-muted-foreground md:-mt-2 md:px-1 md:text-sm">
        {[venue.city, `${venue.courtCount} courts`].filter(Boolean).join(" · ")}
      </span>
      {venue.bookingReady ? (
        <div className="flex gap-1.5 overflow-x-auto px-0.5 md:flex-wrap md:px-1">
          {venue.todayAvailability.starts.map((start) => (
            <span
              className="shrink-0 rounded-[10px] bg-secondary px-3 py-2 text-[13px] font-bold text-secondary-foreground"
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
    </Link>
  )
}
export { VenueGridCard }
