"use client"

import Link from "next/link"
import { Download, Settings } from "lucide-react"

import { Button } from "@workspace/ui/components/button"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@workspace/ui/components/empty"
import { Skeleton } from "@workspace/ui/components/skeleton"

import { BTN_OUTLINE } from "@/components/venue-admin/payments/button-styles"
import { PaymentsKpis } from "@/components/venue-admin/payments/payments-kpis"
import { PaymentsListCard } from "@/components/venue-admin/payments/payments-list-card"
import {
  NextRemittanceCard,
  PaymentMethodsCard,
} from "@/components/venue-admin/payments/payments-side"
import { useSelectedVenue } from "@/components/venue-admin/shell/use-selected-venue"
import { ComingSoon, PageHeader } from "@/components/venue-admin/ui"
import { withVenueParam } from "@/lib/venue-admin/selected-venue"

/** The Payments page: KPIs, proofs to review, and the payout side cards. */
function VenueAdminPage(): React.JSX.Element {
  const { venue, venues, isPending, isError } = useSelectedVenue()
  const settingsHref = withVenueParam(
    "/venue-admin/payments/settings",
    venue?.id,
    venues.length
  )

  return (
    <>
      <PageHeader
        actions={
          <>
            <ComingSoon>
              <Button
                aria-disabled="true"
                className={BTN_OUTLINE}
                disabled
                type="button"
                variant="outline"
              >
                <Download className="size-4" />
                Export
              </Button>
            </ComingSoon>
            <Button asChild className={BTN_OUTLINE} variant="outline">
              <Link href={settingsHref}>
                <Settings className="size-4" />
                Payment settings
              </Link>
            </Button>
          </>
        }
        description="Players pay by QR and upload proof. Check each one and confirm the booking."
        eyebrow="Money"
        title="Payments"
      />

      {isPending ? (
        <Skeleton className="h-64 w-full" />
      ) : isError ? (
        <p className="text-sm text-bad" role="alert">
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
          <PaymentsKpis key={`k-${venue.id}`} venueId={venue.id} />
          <div className="grid items-start gap-5 min-[901px]:grid-cols-[minmax(0,1fr)_minmax(0,320px)]">
            <PaymentsListCard key={`l-${venue.id}`} venueId={venue.id} />
            <div className="flex flex-col gap-5">
              <PaymentMethodsCard
                key={`m-${venue.id}`}
                settingsHref={settingsHref}
                venueId={venue.id}
              />
              <NextRemittanceCard />
            </div>
          </div>
        </>
      )}
    </>
  )
}

export { VenueAdminPage }
