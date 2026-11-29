"use client"

import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@workspace/ui/components/empty"
import { Skeleton } from "@workspace/ui/components/skeleton"

import { useSelectedVenue } from "@/components/venue-admin/shell/use-selected-venue"
import { HowPaymentsWork } from "@/components/venue-admin/payments/how-it-works"
import { PaymentsSummary } from "@/components/venue-admin/payments/payments-summary"
import { PendingReservations } from "@/components/venue-admin/pending-reservations"
import { QrUpload } from "@/components/venue-admin/qr-upload"
import { withVenueParam } from "@/lib/venue-admin/selected-venue"

function VenueAdminPage() {
  const { venue, venues, isPending, isError } = useSelectedVenue()

  return (
    <div className="flex flex-1 flex-col gap-6 p-4 md:p-8">
      <section className="space-y-2">
        <h1 className="font-heading text-[clamp(28px,4vw,40px)] leading-[1.1] font-bold tracking-[-0.03em]">
          Payments
        </h1>
        <p className="max-w-prose text-muted-foreground">
          Check each reported payment against your account before confirming it.
        </p>
      </section>

      {isPending ? (
        <div className="space-y-3">
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-48 w-full" />
        </div>
      ) : isError ? (
        <p className="text-destructive text-sm" role="alert">
          Couldn&apos;t load your venues. Refresh the page to try again.
        </p>
      ) : !venue ? (
        <Empty className="border">
          <EmptyHeader>
            <EmptyTitle>You don&apos;t manage a venue yet</EmptyTitle>
            <EmptyDescription>
              Venue owners and staff see their payment tools here.
            </EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        <>
          <PaymentsSummary
            key={`s-${venue.id}`}
            ratesHref={withVenueParam("/venue-admin/rates", venue.id, venues.length)}
            venueId={venue.id}
          />
          <PendingReservations key={`r-${venue.id}`} venueId={venue.id} />
          <div className="grid gap-6 lg:grid-cols-2">
            <QrUpload key={`q-${venue.id}`} venueId={venue.id} />
            <HowPaymentsWork />
          </div>
        </>
      )}
    </div>
  )
}

export { VenueAdminPage }
