import type { ComponentProps, ReactNode } from "react"
import type { OpenPlayListing } from "@workspace/shared"
import { Button } from "@workspace/ui/components/button"
import { cn } from "@workspace/ui/lib/utils"

import { SeatBalls } from "@/components/site/cards/seat-balls"
import { TicketCard } from "@/components/site/cards/ticket-card"
import { TicketWhen } from "@/components/site/cards/ticket-stub"
import { useViewerTimeZone } from "@/hooks/use-viewer-time-zone"
import { formatGameTime } from "@/lib/open-play/game-time"
import { listingState } from "@/lib/open-play/list-order"
import type { TicketState } from "@/lib/open-play/ticket-state"

/**
 * One clear 3px ring on the focused control (replaces the faint button halo);
 * the ticket itself only lifts. Scroll margin clears the sticky headers.
 */
const TICKET_FOCUS_CLASS =
  "scroll-mt-40 focus-visible:ring-0 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ring focus-visible:outline-solid"

/** Classes for the ticket's action button: 44px, full round, pressed scale. */
const TICKET_ACTION_CLASS = `min-h-11 rounded-full px-5 text-[15px] motion-safe:active:scale-[.97] ${TICKET_FOCUS_CLASS}`

type Ground = ComponentProps<typeof TicketCard>["ground"]

function TicketStatus({
  state,
  capacity,
  taken,
}: {
  state: TicketState
  capacity: number
  taken: number
}) {
  const left = Math.max(capacity - taken, 0)
  return (
    <p className="grid text-[15px] font-semibold">
      {state === "full" ? (
        <span className="text-muted-foreground">Full</span>
      ) : state === "last-seat" ? (
        <span className="inline-flex items-center gap-1.5 text-foreground">
          <span
            aria-hidden="true"
            className="size-2.5 rounded-full bg-ball ring-2 ring-ball-foreground"
          />
          1 seat left
        </span>
      ) : (
        <span className="text-ok">
          {left} {left === 1 ? "seat" : "seats"} open
        </span>
      )}
      {/* SeatBalls already tells screen readers the count. */}
      <span
        aria-hidden="true"
        className="text-[13px] font-medium text-muted-foreground tabular-nums"
      >
        {taken} of {capacity} players
      </span>
    </p>
  )
}

type OpenPlayTicketProps = {
  state: TicketState
  /** Big stub headline, e.g. "7:00 PM". */
  time: string
  /** Day label beside the time; "" hides it (under a day header). */
  day: string
  /** Venue name, plain text or a control. */
  venue: ReactNode
  /** "Court 2 · Cebu City". */
  meta: string
  capacity: number
  taken: number
  action: ReactNode
  ground?: Ground
  as?: "article" | "li" | "div"
  /** Venue heading level; 3 under a section heading, 2 when the card stands alone. */
  headingLevel?: 2 | 3
  className?: string
}

/**
 * One Open Play game as a ticket: time on the coloured stub, venue, seat
 * balls, state label and the action. Presentational; `OpenPlayCard` maps a
 * listing onto it.
 */
function OpenPlayTicket({
  state,
  time,
  day,
  venue,
  meta,
  capacity,
  taken,
  action,
  ground,
  as,
  headingLevel = 3,
  className,
}: OpenPlayTicketProps) {
  const Heading = headingLevel === 2 ? "h2" : "h3"
  return (
    <TicketCard
      as={as}
      // Keeps a focused card clear of the sticky site and day headers.
      className={cn("scroll-mt-40", className)}
      ground={ground}
      state={state}
      stub={<TicketWhen day={day} time={time} />}
    >
      <div className="min-w-0">
        <Heading className="font-heading text-[19px] leading-tight font-semibold tracking-[-0.01em] text-pretty">
          {venue}
        </Heading>
        <p className="mt-0.5 text-[15px] text-muted-foreground">{meta}</p>
      </div>
      <SeatBalls
        capacity={capacity}
        size={capacity > 6 ? "sm" : "md"}
        taken={taken}
      />
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <TicketStatus capacity={capacity} state={state} taken={taken} />
        {action}
      </div>
    </TicketCard>
  )
}

type OpenPlayCardProps = {
  listing: OpenPlayListing
  action: ReactNode
  /** Makes the venue name a button that filters the list to this venue. */
  onVenueClick?: (venueId: string, venueName: string) => void
  /** Day label from `getDayLabel`, computed once per page; "" hides it. */
  day: string
  ground?: Ground
  as?: "article" | "li" | "div"
  headingLevel?: 2 | 3
}

/** Open Play listing rendered as a ticket. The caller supplies the action. */
function OpenPlayCard({
  listing,
  action,
  onVenueClick,
  day,
  ground,
  as,
  headingLevel,
}: OpenPlayCardProps) {
  const viewerZone = useViewerTimeZone()
  const { time, zone } = formatGameTime(
    listing.startsAt,
    listing.venue.timezone,
    viewerZone
  )
  const state = listingState(listing)

  return (
    <OpenPlayTicket
      action={action}
      as={as}
      capacity={listing.capacity}
      day={[day, zone].filter(Boolean).join(" · ")}
      ground={ground}
      headingLevel={headingLevel}
      meta={[
        listing.court.name,
        listing.venue.city,
        listing.host.isVenue ? "Hosted by the venue" : null,
      ]
        .filter(Boolean)
        .join(" · ")}
      state={state}
      taken={state === "full" ? listing.capacity : listing.confirmedSeats}
      time={time}
      venue={
        onVenueClick ? (
          <Button
            className={cn(
              TICKET_FOCUS_CLASS,
              "h-auto rounded-sm p-0 text-left text-[length:inherit] leading-[inherit] font-[inherit] whitespace-normal text-inherit shadow-none",
              "underline-offset-3 hover:text-primary"
            )}
            onClick={() => onVenueClick(listing.venue.id, listing.venue.name)}
            variant="link"
          >
            {listing.venue.name}
          </Button>
        ) : (
          listing.venue.name
        )
      }
    />
  )
}

export { OpenPlayCard, OpenPlayTicket, TICKET_ACTION_CLASS }
export type { OpenPlayCardProps, OpenPlayTicketProps }
