"use client"

import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@workspace/ui/components/empty"
import { Skeleton } from "@workspace/ui/components/skeleton"

import { useSelectedVenue } from "@/components/venue-admin/shell/use-selected-venue"
import { PaymentsSummary } from "@/components/venue-admin/payments/payments-summary"
import { PaymentsTable } from "@/components/venue-admin/payments/payments-table"
import { withVenueParam } from "@/lib/venue-admin/selected-venue"

function VenueAdminPage() {
  const { venue, venues, isPending, isError } = useSelectedVenue()

  return (
    <div className="flex flex-1 flex-col gap-6 p-4 md:p-8">
      <section className="space-y-2">
        <h1 className="font-heading text-[clamp(26px,3vw,34px)] leading-[1.1] font-semibold tracking-[-0.02em]">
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
          <PaymentsTable
            key={`r-${venue.id}`}
            settingsHref={withVenueParam(
              "/venue-admin/payments/settings",
              venue.id,
              venues.length
            )}
            venueId={venue.id}
          />
        </>
      )}
    </div>
  )
}

export { VenueAdminPage }
