"use client"

import { Button } from "@workspace/ui/components/button"
import { Skeleton } from "@workspace/ui/components/skeleton"

import { PaymentSettingsForm } from "@/components/venue-admin/payment-settings-form"
import { BookingHoursForm } from "@/components/venue-admin/rates/booking-hours-form"
import { useSelectedVenue } from "@/components/venue-admin/shell/use-selected-venue"
import { useBookingSettings } from "@/hooks/venue-admin/use-booking-settings"
import { getApiErrorMessage } from "@/lib/api/api-error"

function RatesPage() {
  const { venue, isPending } = useSelectedVenue()
  const settings = useBookingSettings(venue?.id)

  return (
    <div className="flex flex-col gap-6 p-4 md:p-8">
      <header className="space-y-2">
        <h1 className="font-heading text-[clamp(26px,3vw,34px)] leading-[1.1] font-semibold tracking-[-0.02em]">
          Rates and hours
        </h1>
        <p className="max-w-prose text-muted-foreground">
          Set what you charge, when you are open and how far ahead players can
          book.
        </p>
      </header>

      {venue ? <PaymentSettingsForm key={`p-${venue.id}`} venueId={venue.id} /> : null}

      <section
        aria-label="Opening hours and booking rules"
        className="rounded-[24px] border border-border bg-card p-5 md:p-6"
      >
        {isPending || settings.isPending ? (
          <div className="space-y-3">
            <Skeleton className="h-10 w-48" />
            <Skeleton className="h-64 w-full rounded-2xl" />
          </div>
        ) : settings.isError || !venue || !settings.data ? (
          <div className="flex flex-wrap items-center gap-3" role="alert">
            <p className="text-sm text-muted-foreground">
              {getApiErrorMessage(
                settings.error,
                "Couldn’t load your booking settings."
              )}
            </p>
            <Button
              className="min-h-11 rounded-full"
              onClick={() => void settings.refetch()}
              type="button"
              variant="outline"
            >
              Try again
            </Button>
          </div>
        ) : (
          <BookingHoursForm
            key={`${venue.id}-${JSON.stringify(settings.data)}`}
            settings={settings.data}
            venueId={venue.id}
          />
        )}
      </section>
    </div>
  )
}

export { RatesPage }
