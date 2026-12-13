"use client"

import { useState } from "react"
import type { VenueResponse } from "@workspace/shared"

import { Button } from "@workspace/ui/components/button"

import { CloseVenueDialog } from "@/components/settings/close-venue-dialog"
import {
  SectionBody,
  SectionCard,
  SectionHeader,
} from "@/components/venue-admin/ui"

function DangerZoneCard({
  venue,
  isOwner,
}: {
  venue: VenueResponse
  isOwner: boolean
}): React.JSX.Element {
  const [closing, setClosing] = useState(false)
  const closed = venue.status === "INACTIVE"

  return (
    <SectionCard aria-labelledby="dz-h" className="border-bad/40" id="danger">
      <div className="[&_h2]:text-bad">
        <SectionHeader id="dz-h" title="Danger zone" />
      </div>
      <SectionBody className="flex flex-col gap-3">
        <p className="text-[13px] text-muted-foreground">
          {closed
            ? "This venue is closed. Its past records are kept."
            : isOwner
              ? "Closing removes the venue from search for good. Pause bookings and let existing ones finish first."
              : "Only an owner can close this venue."}
        </p>
        {isOwner && !closed ? (
          <>
            <Button
              className="h-9 self-start rounded-lg border-bad/40 text-bad"
              onClick={() => setClosing(true)}
              type="button"
              variant="outline"
            >
              Close this venue
            </Button>
            <CloseVenueDialog
              key={venue.id}
              onOpenChange={setClosing}
              open={closing}
              venueId={venue.id}
              venueName={venue.name}
            />
          </>
        ) : null}
      </SectionBody>
    </SectionCard>
  )
}

export { DangerZoneCard }
