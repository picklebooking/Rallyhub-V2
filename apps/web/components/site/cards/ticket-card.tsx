import type { ReactNode } from "react"
import { cn } from "@workspace/ui/lib/utils"
import { TicketStub } from "./ticket-stub"

/** `own` is for the player's own game; no data feeds it yet. */
type TicketVariant = "open" | "last-seat" | "full" | "own"

type TicketCardProps = {
  /** Picks the stub colours. Always pair it with a visible text label. */
  state: TicketVariant
  /** Stub content, usually `<TicketWhen />`. */
  stub: ReactNode
  /** Body below the torn edge. */
  children: ReactNode
  /** Surface the card sits on, shown through the tear notches. */
  ground?: "background" | "muted"
  as?: "article" | "li" | "div"
  className?: string
}

/**
 * Ticket-shaped card: coloured stub, torn edge, body. 24px radius, hover lift
 * (hover devices, motion-safe), `full` is calmer. Keep one primary link in
 * the body; do not nest interactive elements.
 *
 * @example
 * <TicketCard state="open" stub={<TicketWhen time="7:00 PM" day="Today" />}>
 *   ...venue, seats, action
 * </TicketCard>
 */
function TicketCard({
  state,
  stub,
  children,
  ground = "background",
  as: Tag = "article",
  className,
}: TicketCardProps) {
  return (
    <Tag
      className={cn(
        "rh-ticket",
        ground === "muted" && "[--ticket-ground:var(--muted)]",
        className
      )}
      data-state={state}
    >
      <TicketStub>{stub}</TicketStub>
      <div aria-hidden="true" className="rh-ticket-tear" />
      <div className="grid gap-3.5 px-5 pt-4 pb-4.5">{children}</div>
    </Tag>
  )
}

export { TicketCard }
export type { TicketVariant }
