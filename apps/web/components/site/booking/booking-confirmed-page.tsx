"use client"
import { useRef, useState } from "react"
import Link from "next/link"
import { isAxiosError } from "axios"
import type { ReservationErrorBody } from "@workspace/shared"
import { Button } from "@workspace/ui/components/button"
import { SiteHeader } from "@/components/site/shell/site-header"
import NotFoundPage from "@/components/not-found/not-found-page"
import { authClient } from "@/lib/auth/auth-client"
import { getApiErrorMessage, ReservationApiError } from "@/lib/api/api-error"
import { useReservation } from "@/hooks/reservations/use-reservation"
import { useMarkReservationPaid } from "@/hooks/reservations/use-reservation-mutations"
import { reservationView } from "@/lib/booking/reservation-view"
import {
  BookingStepPanel,
  BookingStepper,
  bookingSteps,
} from "./booking-stepper"
import { PaymentHero, PaymentSteps } from "./payment-steps"
import { ProofForm } from "./proof-form"
import { ReservationItems } from "./reservation-items"
import {
  PaymentSuccess,
  ReservationStatusBanner,
  ReservationStatusPill,
  VenueContact,
} from "./reservation-status-banner"
function BookingConfirmedPage({ reference }: { reference: string }) {
  const session = authClient.useSession()
  if (!reference) return <NotFoundPage />
  return (
    <div className="site-theme min-h-svh bg-background font-sans text-foreground">
      <SiteHeader
        announcement={{
          text: "Short a player? Share an Open Play link and fill the game",
          shortText: "Short a player? Try Open Play",
          href: "/open-play",
        }}
      />
      <main className="mx-auto flex max-w-[1072px] flex-col gap-8 px-4 py-10 md:py-14">
        {session.isPending ? (
          <p role="status">Loading your reservation…</p>
        ) : !session.data ? (
          <section className="flex flex-col items-start gap-4">
            <h1 className="font-heading text-3xl font-bold">
              Sign in to view your reservation
            </h1>
            <p className="text-muted-foreground">
              After signing in, reopen this booking link.
            </p>
            <Button asChild className="min-h-11 rounded-full">
              <Link href="/sign-in">Sign in</Link>
            </Button>
          </section>
        ) : (
          <OwnedReservation
            key={`${session.data.user.id}:${reference}`}
            reference={reference}
          />
        )}
      </main>
    </div>
  )
}
function OwnedReservation({ reference }: { reference: string }) {
  const query = useReservation(reference)
  const paid = useMarkReservationPaid(reference)
  const busy = useRef(false)
  const [proofUnsaved, setProofUnsaved] = useState(false)
  const [paymentError, setPaymentError] = useState<ReservationErrorBody>()
  const [message, setMessage] = useState<string | null>(null)
  async function markPaid() {
    if (busy.current || paid.isPending) return
    busy.current = true
    setPaymentError(undefined)
    setMessage(null)
    try {
      await paid.mutateAsync()
    } catch (error: unknown) {
      if (error instanceof ReservationApiError) setPaymentError(error.body)
      else setMessage(getApiErrorMessage(error))
    } finally {
      busy.current = false
    }
  }
  if (query.isPending) return <p role="status">Loading your reservation…</p>
  if (
    query.isError &&
    isAxiosError(query.error) &&
    query.error.response?.status === 404
  )
    return <NotFoundPage />
  if (!query.data)
    return (
      <div role="alert" className="flex flex-col items-start gap-3">
        <p>Couldn&apos;t load your reservation.</p>
        <Button
          className="min-h-11 rounded-full"
          onClick={() => query.refetch()}
          variant="outline"
        >
          Try again
        </Button>
      </div>
    )
  const reservation = query.data
  const view = reservationView(reservation, paymentError)
  const { status } = reservation
  const succeeded = status === "PAYMENT_SUBMITTED" || status === "CONFIRMED"
  const paying = status === "AWAITING_PAYMENT" && view.steps.length > 0
  const hasAddons =
    reservation.equipment.length > 0 || reservation.openPlay !== null
  const errors = (
    <>
      {paymentError && paymentError.code !== "SLOT_TAKEN_AFTER_EXPIRY" ? (
        <p className="text-sm text-destructive" role="alert">
          {paymentError.message}
        </p>
      ) : null}
      {message ? (
        <p className="text-sm text-destructive" role="alert">
          {message}
        </p>
      ) : null}
    </>
  )
  // Proof typed but not saved would be dropped when the status changes, so
  // block "I've paid" until it is saved or cleared.
  const paidButton = view.showPaidAction ? (
    <>
      <Button
        className="min-h-12 w-full rounded-full px-6 text-base sm:w-auto sm:self-start"
        disabled={paid.isPending || proofUnsaved}
        isLoading={paid.isPending}
        loadingText="Submitting payment…"
        onClick={() => void markPaid()}
      >
        I&apos;ve paid
      </Button>
      {proofUnsaved ? (
        <p className="text-sm text-muted-foreground" role="status">
          Save your proof first, or clear it, then tap &quot;I&apos;ve paid&quot;.
        </p>
      ) : null}
    </>
  ) : null
  return (
    <>
      <p aria-live="polite" className="sr-only">
        {view.title}
      </p>
      {paying || succeeded ? (
        <BookingStepper
          className="mx-auto w-full max-w-xl"
          current={succeeded ? "done" : "payment"}
          steps={bookingSteps(hasAddons)}
        />
      ) : null}
      {query.isError ? (
        <div
          className="flex flex-wrap items-center gap-3 text-sm text-destructive"
          role="alert"
        >
          <p>
            Couldn&apos;t refresh this reservation. The status below may be out
            of date.
          </p>
          <Button
            className="min-h-11 rounded-full"
            onClick={() => query.refetch()}
            variant="outline"
          >
            Refresh status
          </Button>
        </div>
      ) : null}
      <BookingStepPanel
        className="flex flex-col gap-6"
        direction={1}
        stepKey={succeeded ? "done" : paying ? "pay" : "ended"}
      >
        {succeeded ? (
          <PaymentSuccess
            receipt={
              <ReservationItems
                badge={<ReservationStatusPill status={status} />}
                reservation={reservation}
              />
            }
            status={status}
            venueSlug={reservation.venue.slug}
            view={view}
          >
            {view.showProof ? (
              <ProofForm key={reference} reservation={reservation} />
            ) : null}
          </PaymentSuccess>
        ) : paying ? (
          <>
            <ReservationStatusBanner
              eyebrow={reservation.venue.name}
              view={view}
            />
            <PaymentHero reservation={reservation} />
            <PaymentSteps
              onRefresh={() => query.refetch()}
              receipt={<ReservationItems reservation={reservation} />}
              refreshing={query.isFetching}
              reservation={reservation}
            >
              {view.showProof ? (
                <ProofForm
                  key={reference}
                  onUnsavedChange={setProofUnsaved}
                  reservation={reservation}
                />
              ) : null}
              {paidButton}
              {errors}
            </PaymentSteps>
          </>
        ) : (
          <>
            <ReservationStatusBanner
              eyebrow={reservation.venue.name}
              view={view}
            />
            <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
              <div className="rh-rise flex min-w-0 flex-col items-start gap-4 rounded-[24px] border border-border bg-card p-5 md:p-6">
                {paidButton}
                {errors}
                {status === "CANCELLED" ? (
                  <VenueContact venue={reservation.venue} />
                ) : null}
                {status === "EXPIRED" ||
                status === "CANCELLED" ||
                view.contact ? (
                  <Button
                    asChild
                    className="min-h-11 rounded-full"
                    variant="outline"
                  >
                    <Link href={`/venues/${reservation.venue.slug}`}>
                      Book again
                    </Link>
                  </Button>
                ) : null}
              </div>
              <ReservationItems className="rh-rise" reservation={reservation} />
            </div>
          </>
        )}
      </BookingStepPanel>
      {succeeded ? null : (
        <div className="flex flex-wrap items-center gap-x-6 gap-y-1">
          <Link
            className="min-h-11 content-center rounded-md text-sm font-semibold text-primary outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
            href={`/venues/${reservation.venue.slug}`}
          >
            Back to venue
          </Link>
          <Link
            className="min-h-11 content-center rounded-md text-sm font-semibold text-primary outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
            href="/bookings"
          >
            View in My bookings
          </Link>
        </div>
      )}
    </>
  )
}
export { BookingConfirmedPage }
