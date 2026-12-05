import type { ReactNode } from "react"
import { ArrowUpRightIcon } from "lucide-react"
import { cn } from "@workspace/ui/lib/utils"

/**
 * Pieces shared by the venue cards (real `VenueGridCard` and the home page
 * sample card). The card itself is one link with the `rh-ticket` shell; these
 * render only text and shapes, never another interactive element.
 */

/** Status chip on the cover. `lime` is for open slots today. */
function VenueChip({
  lime = false,
  children,
}: {
  lime?: boolean
  children: ReactNode
}) {
  return (
    <span
      className={cn(
        "absolute top-3 left-3 inline-flex max-w-[calc(100%-24px)] items-center rounded-full border px-3 py-1.5 text-[13px] font-semibold",
        lime
          ? "border-transparent bg-ball text-ball-foreground"
          : "border-border bg-card text-foreground shadow-sm"
      )}
    >
      {children}
    </span>
  )
}

/** Start time chips. */
function VenueTimes({ times }: { times: readonly string[] }) {
  return (
    <div className="flex gap-1.5 overflow-x-auto md:flex-wrap">
      {times.map((time) => (
        <span
          className="shrink-0 rounded-full bg-blue-soft px-3 py-1.5 text-[13px] font-semibold whitespace-nowrap text-blue-soft-foreground tabular-nums"
          key={time}
        >
          {time}
        </span>
      ))}
    </div>
  )
}

/**
 * Torn edge plus the footer row: price (or a quiet label) and the action.
 * The action is a span styled as the solid blue button; the card is the link.
 */
function VenueTicketFoot({
  price,
  label,
  action,
  quiet = false,
}: {
  /** Formatted hourly rate, e.g. "₱350". Shown as "From ₱350/hr". */
  price?: string | null
  /** Shown instead of the price when there is none. */
  label?: string
  action: string
  /** Outline action for venues not taking bookings. */
  quiet?: boolean
}) {
  return (
    <>
      <div aria-hidden="true" className="rh-ticket-tear mt-auto" />
      <div className="flex items-center justify-between gap-3 py-3.5 pr-3.5 pl-[18px]">
        {price ? (
          <span className="min-w-0 text-[15px] font-bold whitespace-nowrap tabular-nums">
            <span className="block text-xs font-medium text-muted-foreground">
              From
            </span>
            {price}
            <span className="font-medium text-muted-foreground">/hr</span>
          </span>
        ) : (
          <span className="min-w-0 text-sm text-muted-foreground">{label}</span>
        )}
        <span
          className={cn(
            "inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-full px-5 text-sm font-semibold whitespace-nowrap transition-[background-color,border-color,color,transform] duration-200 motion-safe:group-active:scale-[.97] motion-reduce:transition-none",
            quiet
              ? "border border-border bg-card text-foreground group-hover:border-primary"
              : "bg-primary text-primary-foreground group-hover:bg-primary/90"
          )}
        >
          {action}
          <ArrowUpRightIcon aria-hidden="true" className="size-4" />
        </span>
      </div>
    </>
  )
}

export { VenueChip, VenueTicketFoot, VenueTimes }
