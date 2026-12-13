import type { ReactNode } from "react"
import { cn } from "@workspace/ui/lib/utils"

/**
 * Coloured top section of a `TicketCard`. Its colours come from the card's
 * `data-state`. Renders the ring artwork behind the content.
 *
 * @example <TicketStub><TicketWhen time="7:00 PM" day="Today" /></TicketStub>
 */
function TicketStub({
  children,
  className,
}: {
  children: ReactNode
  className?: string
}) {
  return (
    <div className={cn("rh-ticket-stub py-4 pr-20 pl-5", className)}>
      <svg
        aria-hidden="true"
        className="rh-ticket-art absolute -top-13 -right-13 size-33"
        focusable="false"
        viewBox="-100 -100 200 200"
      >
        <g fill="none" stroke="currentColor" strokeWidth="9">
          <circle r="94" />
          <circle r="70" />
          <circle r="46" />
        </g>
        <circle fill="currentColor" r="23" />
      </svg>
      <div className="relative">{children}</div>
    </div>
  )
}

/**
 * Start time as the stub headline, with the day label stacked under it at
 * every width so stubs in a row share one height (omitted when `day` is
 * empty, e.g. under a day header).
 *
 * @example <TicketWhen time="7:00 PM" day="Sat · Dec 5" />
 */
function TicketWhen({ time, day }: { time: string; day: string }) {
  return (
    <p className="flex flex-col gap-1">
      <span className="font-heading text-[34px] leading-none font-semibold tracking-tight whitespace-nowrap text-(color:--stub-time) tabular-nums">
        {time}
      </span>
      {day ? (
        <span className="text-[15px] font-semibold whitespace-nowrap text-(color:--stub-day)">
          {day}
        </span>
      ) : null}
    </p>
  )
}

export { TicketStub, TicketWhen }
