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
import { HoldCountdown } from "./hold-countdown"
import { PaymentSteps } from "./payment-steps"
import { ProofForm } from "./proof-form"
import { ReservationItems } from "./reservation-items"
import {
  ReservationStatusBanner,
  VenueContact,
} from "./reservation-status-banner"
function BookingConfirmedPage({ reference }: { reference: string }) {
  const session = authClient.useSession()
  if (!reference) return <NotFoundPage />
  return (
    <div className="site-theme min-h-svh bg-background font-sans text-foreground">
      <SiteHeader
        announcement={{
          text: "Open Play join links make it easy to invite players",
          shortText: "Invite players to Open Play",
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
        <Button onClick={() => query.refetch()} variant="outline">
          Try again
        </Button>
      </div>
    )
  const reservation = query.data
  const view = reservationView(reservation, paymentError)
  return (
    <>
      <ReservationStatusBanner status={reservation.status} view={view} />
      {query.isError ? (
        <div
          className="flex flex-wrap items-center gap-3 text-sm text-destructive"
          role="alert"
        >
          <p>
            Couldn&apos;t refresh this reservation. The status below may be out
            of date.
          </p>
          <Button onClick={() => query.refetch()} variant="outline">
            Refresh status
          </Button>
        </div>
      ) : null}
      {reservation.status === "CONFIRMED" ? (
        <ReservationItems reservation={reservation} />
      ) : (
        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
          <div className="flex min-w-0 flex-col gap-6 rounded-[28px] border border-border bg-card p-5 md:p-6">
            {view.steps.length ? (
              <PaymentSteps
                onRefresh={() => query.refetch()}
                refreshing={query.isFetching}
                reservation={reservation}
              />
            ) : null}
            {view.showPaidAction ? (
              <div className="flex flex-col items-start gap-4">
                <HoldCountdown holdExpiresAt={reservation.holdExpiresAt} />
                <Button
                  className="min-h-12 rounded-full px-6"
                  disabled={paid.isPending}
                  isLoading={paid.isPending}
                  loadingText="Submitting payment…"
                  onClick={() => void markPaid()}
                >
                  I&apos;ve paid
                </Button>
              </div>
            ) : null}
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
            {view.showProof ? (
              <ProofForm key={reference} reservation={reservation} />
            ) : null}
            {reservation.status === "CANCELLED" ? (
              <VenueContact venue={reservation.venue} />
            ) : null}
            {reservation.status === "EXPIRED" ||
            reservation.status === "CANCELLED" ? (
              <Button
                asChild
                className="min-h-11 self-start rounded-full"
                variant="outline"
              >
                <Link href={`/venues/${reservation.venue.slug}`}>
                  Book again
                </Link>
              </Button>
            ) : null}
          </div>
          <ReservationItems reservation={reservation} />
        </div>
      )}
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
    </>
  )
}
export { BookingConfirmedPage }
