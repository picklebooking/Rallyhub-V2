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
  const confirmed = status === "CONFIRMED"
  return (
    <section
      aria-live="polite"
      className={confirmed ? "flex flex-col items-center gap-3 text-center" : "flex flex-col gap-3"}
    >
      {confirmed ? (
        <span className="rh-pop mb-2 grid size-24 place-items-center rounded-full bg-ball">
          <svg
            aria-hidden="true"
            className="rh-draw size-[46px] fill-none stroke-ball-foreground"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="4"
            viewBox="0 0 48 48"
          >
            <path d="M10 25l9 9 19-14" />
          </svg>
        </span>
      ) : null}
      <h1 className="rh-fade font-heading text-[clamp(34px,5vw,56px)] leading-[1.08] font-semibold tracking-[-0.02em] text-balance">
        {view.title}
      </h1>
      <p className="max-w-[52ch] text-[17px] text-muted-foreground">{view.description}</p>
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
