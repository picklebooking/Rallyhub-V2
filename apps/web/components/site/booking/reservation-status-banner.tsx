import type { ReservationResponse } from "@workspace/shared"
import type { reservationView } from "@/lib/booking/reservation-view"
function VenueContact({
  venue,
}: {
  venue: { name: string; phone: string | null; email: string | null }
}) {
  return (
    <div className="flex flex-wrap gap-3 text-sm">
      <span>{venue.name}</span>
      {venue.phone ? (
        <a
          className="min-h-11 content-center rounded-md font-semibold text-primary underline focus-visible:ring-3 focus-visible:ring-ring/50"
          href={`tel:${venue.phone.replace(/[^+\d]/g, "")}`}
        >
          {venue.phone}
        </a>
      ) : null}
      {venue.email ? (
        <a
          className="min-h-11 content-center rounded-md font-semibold break-all text-primary underline focus-visible:ring-3 focus-visible:ring-ring/50"
          href={`mailto:${venue.email}`}
        >
          {venue.email}
        </a>
      ) : null}
    </div>
  )
}
function ReservationStatusBanner({
  view,
  status,
}: {
  view: ReturnType<typeof reservationView>
  status: ReservationResponse["status"]
}) {
  return (
    <section className="flex flex-col gap-3" aria-live="polite">
      <h1 className="font-heading text-3xl font-extrabold tracking-normal md:text-4xl">
        {view.title}
      </h1>
      <p className="max-w-prose text-muted-foreground">{view.description}</p>
      {view.contact ? <VenueContact venue={view.contact} /> : null}
      {status === "PAYMENT_SUBMITTED" ? (
        <p className="text-sm text-muted-foreground">
          Your court time stays reserved while the venue checks your payment.
        </p>
      ) : null}
    </section>
  )
}
export { ReservationStatusBanner, VenueContact }
