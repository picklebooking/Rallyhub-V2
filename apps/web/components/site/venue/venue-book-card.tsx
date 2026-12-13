"use client"

import { motion, useReducedMotion } from "framer-motion"
import { ArrowRightIcon } from "lucide-react"

import type { PublicVenueResponse } from "@workspace/shared"
import { Button } from "@workspace/ui/components/button"
import { cn } from "@workspace/ui/lib/utils"

import { formatPrice } from "@/lib/booking/money"

const NOT_READY = "Online booking isn't available yet"
const PAUSED = "This venue is not taking online bookings right now"

/** Primary pill with a lime arrow chip, matching the site's main CTAs. */
function BookCta({
  disabled,
  onClick,
  className,
}: {
  disabled: boolean
  onClick: () => void
  className?: string
}) {
  return (
    <Button
      className={cn(
        "h-14 justify-between gap-3 rounded-full pr-2 pl-6 text-base font-semibold",
        className
      )}
      disabled={disabled}
      onClick={onClick}
    >
      <span>Book a court</span>
      <span
        aria-hidden="true"
        className="flex size-10 items-center justify-center rounded-full bg-ball text-ball-foreground transition-transform duration-300 ease-out group-hover/button:translate-x-0.5 motion-reduce:transition-none"
      >
        <ArrowRightIcon className="size-[18px]" />
      </span>
    </Button>
  )
}

function PriceLine({ rate, compact }: { rate: string; compact?: boolean }) {
  return (
    <span
      className={cn(
        "font-heading leading-[1.1] font-semibold",
        compact ? "text-2xl" : "text-4xl"
      )}
    >
      {formatPrice(rate)}
      <span className="text-[15px] font-medium text-muted-foreground">
        {" "}
        / hour
      </span>
    </span>
  )
}

/**
 * Sticky booking card: a right-column card on lg+, a bottom bar on smaller
 * screens. Both open the booking flow; neither holds booking state.
 */
function VenueBookCard({
  venue,
  onBook,
}: {
  venue: PublicVenueResponse
  onBook: () => void
}) {
  const reduce = useReducedMotion()
  const ready = venue.bookingReady && venue.acceptingBookings
  const notice = venue.acceptingBookings ? NOT_READY : PAUSED
  const rules = [
    {
      k: "Per booking",
      v: `${venue.minDurationHours}–${venue.maxDurationHours} hours`,
    },
    { k: "Booking window", v: `Up to ${venue.horizonDays} days ahead` },
    { k: "Time zone", v: venue.timezone },
  ]
  return (
    <>
      <aside
        aria-label="Book a court"
        className="hidden lg:sticky lg:top-6 lg:block"
      >
        <div className="flex flex-col gap-5 rounded-3xl border border-border bg-card p-6 text-card-foreground shadow-lg">
          {venue.hourlyRate !== null ? (
            <div className="grid gap-1">
              <span className="text-[13px] text-muted-foreground">From</span>
              <PriceLine rate={venue.hourlyRate} />
            </div>
          ) : (
            <h2 className="font-heading text-2xl font-semibold">
              Book a court
            </h2>
          )}
          <dl className="flex flex-col gap-3 border-t border-dashed border-border pt-4 text-sm">
            {rules.map((rule) => (
              <div className="flex justify-between gap-4" key={rule.k}>
                <dt className="text-muted-foreground">{rule.k}</dt>
                <dd className="text-right font-semibold">{rule.v}</dd>
              </div>
            ))}
          </dl>
          {!ready ? (
            <p
              className="rounded-2xl border border-border bg-secondary p-4 text-sm font-semibold text-secondary-foreground"
              role="status"
            >
              {notice}
            </p>
          ) : null}
          <BookCta className="w-full" disabled={!ready} onClick={onBook} />
          {ready ? (
            <p className="text-center text-[13px] text-muted-foreground">
              Pick a time, add extras, then review before you pay.
            </p>
          ) : null}
        </div>
      </aside>
      <motion.div
        animate={{ y: 0, opacity: 1 }}
        className="fixed inset-x-0 bottom-0 z-20 border-t border-border bg-background px-4 pt-3 pb-[max(env(safe-area-inset-bottom),12px)] lg:hidden"
        initial={reduce ? false : { y: "100%", opacity: 0 }}
        transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1], delay: 0.2 }}
      >
        <div className="mx-auto flex max-w-[1280px] items-center justify-between gap-4">
          <div className="grid min-w-0 gap-0.5">
            {!ready ? (
              <span className="text-sm font-semibold">{notice}</span>
            ) : venue.hourlyRate !== null ? (
              <>
                <span className="text-xs text-muted-foreground">From</span>
                <PriceLine compact rate={venue.hourlyRate} />
              </>
            ) : (
              <span className="text-sm text-muted-foreground">
                {venue.minDurationHours}–{venue.maxDurationHours} hours per
                booking
              </span>
            )}
          </div>
          <BookCta className="shrink-0" disabled={!ready} onClick={onBook} />
        </div>
      </motion.div>
    </>
  )
}

export { VenueBookCard }
