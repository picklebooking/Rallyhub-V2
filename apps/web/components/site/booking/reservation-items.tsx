import type { ReactNode } from "react"
import type { ReservationResponse } from "@workspace/shared"
import { Badge } from "@workspace/ui/components/badge"
import { cn } from "@workspace/ui/lib/utils"
import { formatPrice } from "@/lib/booking/money"
import { formatReservationRange } from "@/lib/booking/reservation-view"

/** Compact receipt: reference, court lines, rentals, Open Play and the total. */
function ReservationItems({
  reservation,
  badge,
  className,
}: {
  reservation: ReservationResponse
  /** Optional status pill shown beside the reference. */
  badge?: ReactNode
  className?: string
}) {
  const { timezone } = reservation.venue
  return (
    <section
      aria-label="Booking summary"
      className={cn(
        "flex flex-col gap-4 rounded-[24px] border border-border bg-card p-5 text-left md:p-6",
        className
      )}
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-0.5">
          <span className="text-xs font-semibold tracking-[0.08em] text-muted-foreground uppercase">
            Booking reference
          </span>
          <span className="font-heading text-xl font-bold tracking-wide break-all">
            {reservation.reference}
          </span>
        </div>
        {badge}
      </div>
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
        <h2 className="font-heading text-base font-semibold">
          {reservation.venue.name}
        </h2>
        <span className="text-xs text-muted-foreground">
          Times in {timezone}
        </span>
      </div>
      <ul className="flex flex-col">
        {reservation.items.map((item) => {
          const range = formatReservationRange(item.start, item.end, timezone)
          return (
            <li
              className="flex items-start justify-between gap-4 border-t border-dashed border-border py-3"
              key={item.bookingId}
            >
              <div className="flex min-w-0 flex-col gap-0.5">
                <span className="font-semibold">{item.courtName}</span>
                <span className="text-sm text-muted-foreground">
                  {range.date} · {range.time}
                </span>
                <span className="text-xs text-muted-foreground">
                  {item.durationHours}{" "}
                  {item.durationHours === 1 ? "hour" : "hours"}
                </span>
              </div>
              <span className="font-heading font-semibold tabular-nums">
                {formatPrice(item.price)}
              </span>
            </li>
          )
        })}
        {reservation.equipment.map((line) => (
          <li
            className="flex items-start justify-between gap-4 border-t border-dashed border-border py-3 text-sm"
            key={line.equipmentId}
          >
            <div className="flex min-w-0 flex-col gap-0.5">
              <span className="font-semibold break-words">{line.name}</span>
              <span className="text-muted-foreground">
                Rental · {line.quantity} × {formatPrice(line.unitPrice)}
              </span>
            </div>
            <span className="font-semibold tabular-nums">
              {formatPrice(line.subtotal)}
            </span>
          </li>
        ))}
        {reservation.openPlay ? (
          <li className="flex items-center justify-between gap-4 border-t border-dashed border-border py-3 text-sm">
            <Badge className="bg-ball text-ball-foreground">Open Play</Badge>
            <span className="text-muted-foreground">Join link ready</span>
          </li>
        ) : null}
      </ul>
      <div className="flex items-baseline justify-between gap-4 border-t border-dashed border-border pt-4">
        <span className="text-sm text-muted-foreground">Total</span>
        <span className="font-heading text-2xl font-bold tabular-nums">
          {formatPrice(reservation.total)}
        </span>
      </div>
    </section>
  )
}
export { ReservationItems }
