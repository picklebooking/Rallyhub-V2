import { RiUserLine } from "@remixicon/react"
import type { OpenPlayListing } from "@workspace/shared"
import { Button } from "@workspace/ui/components/button"
import { cn } from "@workspace/ui/lib/utils"

import { formatStartsAt } from "@/components/open-play/open-play-dates"

type OpenPlayCardProps = {
  listing: OpenPlayListing
  action: React.ReactNode
  onVenueClick?: (venueId: string, venueName: string) => void
}

const MAX_SEATS = 12

function OpenPlayCard({ listing, action, onVenueClick }: OpenPlayCardProps) {
  const seatsLeft = Math.max(listing.capacity - listing.confirmedSeats, 0)
  const seats = Array.from(
    { length: Math.min(listing.capacity, MAX_SEATS) },
    (_, i) => i < listing.confirmedSeats
  )

  return (
    <article className="group grid gap-5 rounded-[26px] border border-border bg-card p-6 transition-transform duration-500 ease-out hover:-translate-y-1.5 motion-reduce:transition-none motion-reduce:hover:translate-y-0">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
          {formatStartsAt(listing.startsAt, listing.venue.timezone)}
        </span>
        <span
          className={cn(
            "rounded-full px-3 py-1 text-xs font-semibold",
            listing.isFull
              ? "bg-muted text-muted-foreground"
              : "bg-ball text-ball-foreground"
          )}
        >
          {listing.isFull ? "Full" : `${seatsLeft} open`}
        </span>
      </div>
      <div>
        <h3 className="font-heading text-2xl leading-tight font-semibold tracking-[-0.02em]">
          {onVenueClick ? (
            <Button
              className="h-auto p-0 text-left font-[inherit] text-[inherit] hover:text-primary"
              onClick={() => onVenueClick(listing.venue.id, listing.venue.name)}
              variant="link"
            >
              {listing.venue.name}
            </Button>
          ) : (
            listing.venue.name
          )}
        </h3>
        <p className="mt-1.5 text-sm text-muted-foreground">
          {[listing.court.name, listing.venue.city].filter(Boolean).join(" · ")}
        </p>
      </div>
      <div
        aria-label={`${listing.confirmedSeats} of ${listing.capacity} players`}
        className="flex items-center"
        role="img"
      >
        {seats.map((filled, i) => (
          <span
            aria-hidden="true"
            className={cn(
              "-ml-2 grid size-[42px] place-items-center rounded-full border-2 first:ml-0",
              filled
                ? i % 2
                  ? "border-card bg-blue-soft text-blue-soft-foreground"
                  : "border-card bg-ball text-ball-foreground"
                : "border-dashed border-border text-muted-foreground"
            )}
            key={i}
          >
            {filled ? <RiUserLine className="size-4" /> : "+"}
          </span>
        ))}
        {listing.capacity > MAX_SEATS ? (
          <span className="ml-2 text-sm text-muted-foreground">
            {listing.confirmedSeats} / {listing.capacity}
          </span>
        ) : null}
      </div>
      <div className="flex items-center justify-between gap-3">
        <span className="text-sm text-muted-foreground tabular-nums">
          {listing.confirmedSeats} / {listing.capacity} players
        </span>
        {action}
      </div>
    </article>
  )
}

export { OpenPlayCard }
export type { OpenPlayCardProps }
