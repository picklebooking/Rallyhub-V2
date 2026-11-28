import type { ReservationResponse } from "@workspace/shared"
import { formatPrice } from "@/lib/booking/money"
import { formatReservationTime } from "@/lib/booking/reservation-view"
function ReservationItems({
  reservation,
}: {
  reservation: ReservationResponse
}) {
  return (
    <section className="flex flex-col gap-4 rounded-3xl border border-border bg-card p-5 md:p-6">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="font-heading text-xl font-bold">
          {reservation.venue.name}
        </h2>
        <span className="text-sm font-semibold">{reservation.reference}</span>
      </div>
      <p className="text-xs text-muted-foreground">
        All times in {reservation.venue.timezone}.
      </p>
      <ul className="divide-y divide-border">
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
      </ul>
      <div className="flex items-center justify-between border-t border-border pt-4">
        <span className="font-semibold">Total</span>
        <span className="font-heading text-2xl font-bold">
          {formatPrice(reservation.total)}
        </span>
      </div>
    </section>
  )
}
export { ReservationItems }
