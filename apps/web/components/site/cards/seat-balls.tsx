import { Plus } from "lucide-react"
import { cn } from "@workspace/ui/lib/utils"

/** Most seat tokens drawn; larger games show the cap plus a numeric count. */
const MAX_SEATS = 8

/** Pickleball drawn in `currentColor`; holes use `--hole`. Decorative only. */
function Ball({ className }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      className={cn("size-full", className)}
      focusable="false"
      viewBox="-50 -50 100 100"
    >
      <circle fill="currentColor" r="50" />
      <g style={{ fill: "var(--hole)" }}>
        <circle r="6" />
        <circle cx="24" r="5" />
        <circle cx="12" cy="20.8" r="5" />
        <circle cx="-12" cy="20.8" r="5" />
        <circle cx="-24" r="5" />
        <circle cx="-12" cy="-20.8" r="5" />
        <circle cx="12" cy="-20.8" r="5" />
        <circle cx="40" r="4" />
        <circle cx="28.3" cy="28.3" r="4" />
        <circle cy="40" r="4" />
        <circle cx="-28.3" cy="28.3" r="4" />
        <circle cx="-40" r="4" />
        <circle cx="-28.3" cy="-28.3" r="4" />
        <circle cy="-40" r="4" />
        <circle cx="28.3" cy="-28.3" r="4" />
      </g>
    </svg>
  )
}

type SeatBallsProps = {
  capacity: number
  /** Confirmed seats taken. */
  taken: number
  /** Token diameter. `md` for cards, `sm` for dense rows. */
  size?: "sm" | "md"
  className?: string
}

/**
 * Seat tokens for one game: a lime pickleball per taken seat, a dashed ring
 * per open seat. Visuals are `aria-hidden`; screen readers get "3 of 4 seats
 * taken". Open seats rotate and the first previews a ball on hover/keyboard focus of
 * the enclosing `.rh-ticket` (motion-safe only, see globals.css).
 *
 * @example <SeatBalls capacity={4} taken={3} />
 */
function SeatBalls({
  capacity,
  taken,
  size = "md",
  className,
}: SeatBallsProps) {
  const total = Math.max(capacity, 0)
  const filled = Math.min(Math.max(taken, 0), total)
  const open = total - filled
  const capped = total > MAX_SEATS
  // Keep one open ring visible when seats remain, even if taken >= cap.
  const shownTaken = capped
    ? Math.min(filled, open > 0 ? MAX_SEATS - 1 : MAX_SEATS)
    : filled
  const shownTotal = Math.min(total, MAX_SEATS)
  const dim = size === "sm" ? "size-6" : "size-[34px]"

  return (
    <div className={cn("flex flex-wrap items-center gap-1.5", className)}>
      <span className="sr-only">
        {filled} of {total} {total === 1 ? "seat" : "seats"} taken
      </span>
      <div aria-hidden="true" className="flex flex-wrap items-center gap-1.5">
        {Array.from({ length: shownTotal }, (_, i) =>
          i < shownTaken ? (
            <span
              className={cn(
                "rh-seat-ball relative flex-none rounded-full",
                dim
              )}
              key={i}
            >
              <Ball />
            </span>
          ) : (
            <span
              className={cn(
                "rh-seat-open relative grid flex-none place-items-center rounded-full border-2 border-dashed border-faint-foreground text-faint-foreground",
                i === shownTaken && "rh-seat-first",
                dim
              )}
              key={i}
            >
              <span className="rh-seat-ghost rh-seat-ball absolute -inset-0.5">
                <Ball />
              </span>
              <Plus className="rh-seat-plus size-4" />
            </span>
          )
        )}
        {capped ? (
          <span className="pl-1 text-sm font-semibold text-muted-foreground tabular-nums">
            {filled}/{total}
          </span>
        ) : null}
      </div>
    </div>
  )
}

export { Ball, SeatBalls }
