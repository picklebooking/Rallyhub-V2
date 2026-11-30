"use client"

import { Button } from "@workspace/ui/components/button"
import { Skeleton } from "@workspace/ui/components/skeleton"
import { useSelectedVenue } from "@/components/venue-admin/shell/use-selected-venue"
import { BrandThemeSettings } from "@/components/dashboard/brand-theme-settings"
import { VenueDetailsForm } from "./venue-details-form"
import { VenuePhotos } from "./venue-photos"

function SettingsPage() {
  const { venue, isPending, isError } = useSelectedVenue()

  return (
    <div className="flex flex-col gap-7 p-4 md:p-8">
      <header className="space-y-2">
        <h1 className="font-heading text-3xl font-semibold tracking-normal md:text-4xl">
          Venue settings
        </h1>
        <p className="max-w-prose text-muted-foreground">
          Manage the details and photos players see when they find your venue.
        </p>
      </header>
      {isPending ? (
        <Skeleton className="h-96 w-full max-w-3xl rounded-2xl" />
      ) : isError ? (
        <div className="space-y-3" role="alert">
          <p>Couldn&apos;t load your venues.</p>
          <Button onClick={() => window.location.reload()} variant="outline">
            Try again
          </Button>
        </div>
      ) : venue ? (
        <div className="max-w-6xl space-y-10">
          <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(320px,0.85fr)]">
            <VenueDetailsForm key={venue.id} venueId={venue.id} />
            <VenuePhotos key={`${venue.id}-photos`} venueId={venue.id} />
          </div>
          <section aria-labelledby="appearance-heading" className="space-y-3">
            <div>
              <h2
                className="font-heading text-xl font-semibold"
                id="appearance-heading"
              >
                Dashboard appearance
              </h2>
              <p className="text-sm text-muted-foreground">
                Choose the colors shown in this browser.
              </p>
            </div>
            <BrandThemeSettings />
          </section>
        </div>
      ) : (
        <p className="text-muted-foreground">
          No venue is available for this workspace.
        </p>
      )}
    </div>
  )
}

export { SettingsPage }
