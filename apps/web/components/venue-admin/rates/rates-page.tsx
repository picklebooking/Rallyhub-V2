"use client"

import { Copy } from "lucide-react"

import { Button } from "@workspace/ui/components/button"
import { Skeleton } from "@workspace/ui/components/skeleton"

import { PlannedSettings } from "@/components/venue-admin/rates/planned-settings"
import { RatesEditor } from "@/components/venue-admin/rates/rates-editor"
import { useSelectedVenue } from "@/components/venue-admin/shell/use-selected-venue"
import { ComingSoon, PageHeader } from "@/components/venue-admin/ui"
import { useBookingSettings } from "@/hooks/venue-admin/use-booking-settings"
import { usePaymentSettings } from "@/hooks/venue-admin/use-venue-admin"
import { getApiErrorMessage } from "@/lib/api/api-error"

function LoadingState(): React.JSX.Element {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,320px)] gap-5 max-[900px]:grid-cols-1">
      <div className="flex flex-col gap-5">
        <Skeleton className="h-[420px] rounded-xl" />
        <Skeleton className="h-[300px] rounded-xl" />
      </div>
      <Skeleton className="h-[220px] rounded-xl" />
    </div>
  )
}

function RatesPage(): React.JSX.Element {
  const { venue, isPending } = useSelectedVenue()
  const booking = useBookingSettings(venue?.id)
  const payment = usePaymentSettings(venue?.id)

  const failed = booking.isError || payment.isError
  const error = booking.error ?? payment.error

  return (
    <>
      <PageHeader
        actions={
          <ComingSoon>
            <Button
              aria-disabled="true"
              className="h-9 gap-2 rounded-lg px-3.5 text-[13px] font-medium"
              disabled
              type="button"
              variant="outline"
            >
              <Copy className="size-4" />
              Copy from another venue
            </Button>
          </ComingSoon>
        }
        description={`When players can book, the rules they book under, and what each hour costs.${booking.data ? ` Times are in ${booking.data.timezone}.` : ""}`}
        eyebrow="Manage"
        title="Rates and hours"
      />

      {failed ? (
        <div className="flex flex-wrap items-center gap-3" role="alert">
          <p className="text-sm text-muted-foreground">
            {getApiErrorMessage(error, "Couldn’t load your rates and hours.")}
          </p>
          <Button
            onClick={() => {
              void booking.refetch()
              void payment.refetch()
            }}
            type="button"
            variant="outline"
          >
            Try again
          </Button>
        </div>
      ) : isPending || !venue || !booking.data || !payment.data ? (
        <LoadingState />
      ) : (
        <>
          <RatesEditor
            booking={booking.data}
            key={venue.id}
            payment={payment.data}
            venueId={venue.id}
          />
          <PlannedSettings />
        </>
      )}
    </>
  )
}

export { RatesPage }
