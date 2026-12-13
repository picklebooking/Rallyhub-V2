"use client"
import Link from "next/link"
import type { PublicVenueListItem } from "@workspace/shared"
import { cn } from "@workspace/ui/lib/utils"
import {
  VenueChip,
  VenueTicketFoot,
  VenueTimes,
} from "@/components/site/cards/venue-ticket"
import { VenueCover } from "@/components/site/venue/venue-cover"
import { formatPrice } from "@/lib/booking/money"
import { venueHref } from "@/lib/booking/day-link"

function chipFor(venue: PublicVenueListItem): { text: string; lime: boolean } {
  if (!venue.bookingReady) return { text: "Booking unavailable", lime: false }
  const open = venue.todayAvailability.openSlotCount
  return open > 0
    ? { text: `${open} open today`, lime: true }
    : { text: "No open slots today", lime: false }
}

/**
 * Venue card on the ticket shell: cover, status chip, name and today's start
 * times, then a torn edge with the price and the action. The whole card is
 * one link to the venue page. Venues not taking bookings read calmer.
 *
 * Sits on `--background` (venues page grid, home venues rail); the tear
 * notches assume that ground.
 */
function VenueGridCard({
  venue,
  date,
}: {
  venue: PublicVenueListItem
  date?: string
}) {
  const ready = venue.bookingReady
  const chip = chipFor(venue)
  const times = ready
    ? venue.todayAvailability.starts.map((start) =>
        new Intl.DateTimeFormat("en-PH", {
          timeZone: venue.timezone,
          hour: "numeric",
          minute: "2-digit",
        }).format(new Date(start))
      )
    : []

  return (
    <Link className="rh-ticket group" href={venueHref(venue.slug, date)}>
      <div className="relative p-2 pb-0">
        <VenueCover
          className={cn(
            "h-[190px] rounded-2xl md:h-[210px]",
            !ready && "saturate-[.35]"
          )}
          name={venue.name}
          src={venue.coverImage}
          variant="grid"
        />
        <VenueChip lime={chip.lime}>{chip.text}</VenueChip>
      </div>
      <div className="grid content-start gap-3 px-[18px] pt-3.5 pb-4">
        <div className="min-w-0">
          <span
            className={cn(
              "block font-heading text-lg leading-tight font-semibold tracking-[-0.01em] md:text-xl",
              ready ? "group-hover:text-primary" : "text-muted-foreground"
            )}
          >
            {venue.name}
          </span>
          <p className="mt-1 text-sm text-muted-foreground">
            {[venue.city, `${venue.courtCount} courts`]
              .filter(Boolean)
              .join(" · ")}
          </p>
        </div>
        {times.length > 0 ? <VenueTimes times={times} /> : null}
      </div>
      <VenueTicketFoot
        action={ready ? "Book now" : "View venue"}
        label={ready ? "Choose a time" : "Not taking bookings"}
        price={
          ready && venue.hourlyRate !== null
            ? formatPrice(venue.hourlyRate)
            : null
        }
        quiet={!ready}
      />
    </Link>
  )
}
export { VenueGridCard }
