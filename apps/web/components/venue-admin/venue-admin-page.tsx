"use client"

import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@workspace/ui/components/empty"
import { Skeleton } from "@workspace/ui/components/skeleton"

import { useSelectedVenue } from "@/components/venue-admin/shell/use-selected-venue"
import { PaymentSettingsForm } from "@/components/venue-admin/payment-settings-form"
import { PendingReservations } from "@/components/venue-admin/pending-reservations"
import { QrUpload } from "@/components/venue-admin/qr-upload"

function VenueAdminPage() {
  const { venue, isPending, isError } = useSelectedVenue()

  return (
    <div className="flex flex-1 flex-col gap-6 p-4 md:p-8">
      <section className="space-y-2">
        <h1 className="font-heading text-[clamp(28px,4vw,40px)] leading-[1.1] font-semibold tracking-[-0.03em]">
          Payments
        </h1>
        <p className="max-w-prose text-muted-foreground">
          Set your rates and QR code, then check each reported payment against
          your account before confirming.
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
          <PendingReservations key={`r-${venue.id}`} venueId={venue.id} />
          <div className="grid gap-6 lg:grid-cols-2">
            <QrUpload key={`q-${venue.id}`} venueId={venue.id} />
            <PaymentSettingsForm key={`p-${venue.id}`} venueId={venue.id} />
          </div>
        </>
      )}
    </div>
  )
}

export { VenueAdminPage }
