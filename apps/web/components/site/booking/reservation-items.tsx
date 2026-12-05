import type { ReservationResponse } from "@workspace/shared"
import { formatPrice } from "@/lib/booking/money"
import { formatReservationTime } from "@/lib/booking/reservation-view"
function ReservationItems({
  reservation,
}: {
  reservation: ReservationResponse
}) {
  return (
    <section className="rh-fade overflow-hidden rounded-[28px] border border-border bg-card text-left">
      <div className="flex flex-wrap items-center justify-between gap-4 bg-ink-band px-6 py-5 text-hero-foreground">
        <div className="grid gap-1">
          <small className="text-xs opacity-65">Booking reference</small>
          <b className="font-heading text-xl font-bold tracking-wide">
            {reservation.reference}
          </b>
        </div>
        <div className="grid gap-1 text-right">
          <small className="text-xs opacity-65">Total</small>
          <b className="font-heading text-xl font-bold">
            {formatPrice(reservation.total)}
          </b>
        </div>
      </div>
      <div className="grid gap-1 p-6">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="font-heading text-xl font-bold">
            {reservation.venue.name}
          </h2>
          <span className="text-xs text-muted-foreground">
            All times in {reservation.venue.timezone}.
          </span>
        </div>
        <ul className="divide-y divide-dashed divide-border">
          {reservation.items.map((item) => (
            <li
              className="flex flex-wrap items-start justify-between gap-3 py-4"
              key={item.bookingId}
            >
              <div className="flex min-w-0 flex-col gap-1">
                <span className="font-semibold">{item.courtName}</span>
                <span className="text-sm text-muted-foreground">
                  {formatReservationTime(item.start, reservation.venue.timezone)}{" "}
                  – {formatReservationTime(item.end, reservation.venue.timezone)}
                </span>
                <span className="text-xs text-muted-foreground">
                  {item.durationHours}{" "}
                  {item.durationHours === 1 ? "hour" : "hours"}
                </span>
              </div>
              <span className="font-semibold">{formatPrice(item.price)}</span>
            </li>
          ))}
          {reservation.equipment.map((line) => (
            <li
              className="flex flex-wrap items-start justify-between gap-3 py-4"
              key={line.equipmentId}
            >
              <div className="flex min-w-0 flex-col gap-1">
                <span className="font-semibold break-words">{line.name}</span>
                <span className="text-sm text-muted-foreground">
                  Equipment · {line.quantity} × {formatPrice(line.unitPrice)}
                </span>
              </div>
              <span className="font-semibold">{formatPrice(line.subtotal)}</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
export { ReservationItems }
