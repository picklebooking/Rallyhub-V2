"use client"

import { Copy, Link as LinkIcon } from "lucide-react"
import type { VenueResponse } from "@workspace/shared"
import { toast } from "sonner"

import { Button } from "@workspace/ui/components/button"

import {
  publicVenuePath,
  statusLabel,
  statusTone,
} from "@/components/settings/settings-model"
import {
  SectionBody,
  SectionCard,
  SectionHeader,
  StatusChip,
  ToggleRow,
} from "@/components/venue-admin/ui"
import { useSetBookingsPaused } from "@/hooks/venue-admin/use-venue-lifecycle"

function VisibilityCard({
  venue,
  isOwner,
}: {
  venue: VenueResponse
  isOwner: boolean
}): React.JSX.Element {
  const { slug, status } = venue
  const path = publicVenuePath(slug)
  const setPaused = useSetBookingsPaused(venue.id)
  const paused = venue.bookingsPausedAt !== null

  async function copyLink(): Promise<void> {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}${path}`)
      toast.success("Link copied")
    } catch {
      toast.error("Couldn't copy the link")
    }
  }

  return (
    <SectionCard aria-labelledby="pb-h">
      <SectionHeader
        actions={
          <StatusChip tone={statusTone(status)}>
            {statusLabel[status]}
          </StatusChip>
        }
        id="pb-h"
        title="Visibility"
      />
      <SectionBody className="flex flex-col gap-4">
        <ToggleRow
          checked={status === "ACTIVE" && !paused}
          className="items-start py-0"
          description={
            status !== "ACTIVE"
              ? "Available once the venue is live."
              : isOwner
                ? "Turn off to pause new online bookings. Your page stays up and staff can still add bookings."
                : "Only an owner can change this."
          }
          disabled={!isOwner || status !== "ACTIVE" || setPaused.isPending}
          onCheckedChange={(accepting) => setPaused.mutate(!accepting)}
          title="Accepting bookings"
        />
        <div className="flex h-[38px] min-w-0 items-center gap-2 rounded-lg border border-border bg-card pr-1 pl-3">
          <LinkIcon
            aria-hidden="true"
            className="size-[15px] shrink-0 text-muted-foreground"
          />
          <span className="min-w-0 flex-1 truncate text-[13px]">{path}</span>
          <Button
            aria-label="Copy link"
            className="size-7 rounded-lg"
            onClick={() => void copyLink()}
            size="icon"
            type="button"
            variant="ghost"
          >
            <Copy aria-hidden="true" className="size-[15px]" />
          </Button>
        </div>
      </SectionBody>
    </SectionCard>
  )
}

export { VisibilityCard }
