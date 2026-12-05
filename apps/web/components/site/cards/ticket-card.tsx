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
  /** Shorthand for `--ticket-ground`: the surface the card sits on. */
  ground?: "background" | "muted" | "surface-soft" | "secondary"
  as?: "article" | "li" | "div"
  className?: string
}

/**
 * Ticket-shaped card: coloured stub, torn edge, body. 24px radius, hover lift
 * (hover devices, motion-safe), `full` is calmer. Keep one primary link in
 * the body; do not nest interactive elements.
 *
 * The tear notches are painted with `--ticket-ground`, so it must equal the
 * surface behind the card. Default is `--background`. Set it with the `ground`
 * shorthand, or any custom surface via `className="[--ticket-ground:...]"` or
 * an inline style. Note `--muted` and `--surface-soft` are the same in light
 * mode but differ in dark mode, so pick the token the parent really uses.
 *
 * The `.rh-ticket` rules in globals.css are unlayered, so they beat Tailwind
 * utilities: background, border, radius, shadow, display/flex and transform
 * classes passed in `className` have no effect. Use it for spacing, sizing,
 * scroll margin or custom properties only.
 *
 * @example
 * <TicketCard state="open" stub={<TicketWhen time="7:00 PM" day="Today" />}>
 *   ...venue, seats, action
 * </TicketCard>
 */
const GROUND_CLASS = {
  muted: "[--ticket-ground:var(--muted)]",
  "surface-soft": "[--ticket-ground:var(--surface-soft)]",
  secondary: "[--ticket-ground:var(--secondary)]",
} as const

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
        ground !== "background" && GROUND_CLASS[ground],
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
