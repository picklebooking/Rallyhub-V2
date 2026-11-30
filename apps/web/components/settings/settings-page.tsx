"use client"

import { Button } from "@workspace/ui/components/button"
import { Skeleton } from "@workspace/ui/components/skeleton"

import { SettingsWorkspace } from "@/components/settings/settings-workspace"
import { useSelectedVenue } from "@/components/venue-admin/shell/use-selected-venue"
import { PageHeader } from "@/components/venue-admin/ui"

function SettingsPage(): React.JSX.Element {
  const { venue, isPending, isError } = useSelectedVenue()

  if (isPending)
    return (
      <>
        <PageHeader eyebrow="Configuration" title="Venue settings" />
        <Skeleton className="h-96 w-full rounded-xl" />
      </>
    )

  if (isError)
    return (
      <>
        <PageHeader eyebrow="Configuration" title="Venue settings" />
        <div className="space-y-3" role="alert">
          <p>Couldn&apos;t load your venues.</p>
          <Button
            className="rounded-lg"
            onClick={() => window.location.reload()}
            variant="outline"
          >
            Try again
          </Button>
        </div>
      </>
    )

  if (!venue)
    return (
      <>
        <PageHeader eyebrow="Configuration" title="Venue settings" />
        <p className="text-muted-foreground">
          No venue is available for this workspace.
        </p>
      </>
    )

  return <SettingsWorkspace key={venue.id} venueId={venue.id} />
}

export { SettingsPage }
