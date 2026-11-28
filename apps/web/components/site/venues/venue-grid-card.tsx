"use client"
import { useState } from "react"
import Link from "next/link"
import type { PublicVenue } from "@workspace/shared"
import { VenueCover } from "@/components/site/venue/venue-cover"
import { useVenueAvailability } from "@/hooks/public/use-venue-availability"
import { venueDate } from "@/lib/booking/dates"
import { formatPrice } from "@/lib/booking/money"

function VenueGridCard({ venue }: { venue: PublicVenue }) {
  const [now] = useState(() => new Date())
  const availability = useVenueAvailability(
    venue.slug,
    venueDate(now, venue.timezone)
  )
  const slots =
    availability.data?.courts.flatMap((c) =>
      c.slots.filter((s) => s.state === "available")
    ) ?? []
  const starts = [...new Set(slots.map((s) => s.start))].sort().slice(0, 3)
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
            : availability.isPending
              ? "Checking today…"
              : availability.isError
                ? "Check availability"
                : `${slots.length} open today`}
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
      {venue.bookingReady &&
      !availability.isPending &&
      !availability.isError ? (
        <div className="flex gap-1.5 overflow-x-auto px-0.5 md:flex-wrap md:px-1">
          {starts.map((start) => (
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
          {starts.length === 0 ? (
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
