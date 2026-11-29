"use client"

import Link from "next/link"
import { RiArrowLeftLine } from "@remixicon/react"

import { Skeleton } from "@workspace/ui/components/skeleton"

import { QrUpload } from "@/components/venue-admin/qr-upload"
import { useSelectedVenue } from "@/components/venue-admin/shell/use-selected-venue"
import { withVenueParam } from "@/lib/venue-admin/selected-venue"

function PaymentSettingsPage() {
  const { venue, venues, isPending } = useSelectedVenue()
  const back = withVenueParam("/venue-admin/payments", venue?.id, venues.length)
  const rates = withVenueParam("/venue-admin/rates", venue?.id, venues.length)

  return (
    <div className="flex flex-col gap-6 p-4 md:p-8">
      <header className="space-y-2">
        <Link
          className="inline-flex min-h-11 items-center gap-1.5 rounded-md text-sm font-medium text-muted-foreground outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
          href={back}
        >
          <RiArrowLeftLine aria-hidden="true" className="size-4" />
          Back to payments
        </Link>
        <h1 className="font-heading text-[clamp(26px,3vw,34px)] leading-[1.1] font-semibold tracking-[-0.02em]">
          Payment settings
        </h1>
        <p className="max-w-prose text-muted-foreground">
          Where players send their payment. Set your hourly rates under{" "}
          <Link
            className="font-medium text-primary underline-offset-4 hover:underline"
            href={rates}
          >
            Rates and hours
          </Link>
          .
        </p>
      </header>

      {isPending ? (
        <Skeleton className="h-64 w-full max-w-2xl" />
      ) : venue ? (
        <div className="max-w-2xl">
          <QrUpload key={venue.id} venueId={venue.id} />
        </div>
      ) : null}
    </div>
  )
}

export { PaymentSettingsPage }
