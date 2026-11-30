"use client"

import { Copy, Link as LinkIcon } from "lucide-react"
import type { VenueStatus } from "@workspace/shared"
import { toast } from "sonner"

import { Button } from "@workspace/ui/components/button"

import {
  publicVenuePath,
  statusLabel,
  statusTone,
} from "@/components/settings/settings-model"
import {
  ComingSoonBadge,
  SectionBody,
  SectionCard,
  SectionHeader,
  StatusChip,
  ToggleRow,
} from "@/components/venue-admin/ui"

type VisibilityCardProps = { slug: string; status: VenueStatus }

function VisibilityCard({ slug, status }: VisibilityCardProps): React.JSX.Element {
  const path = publicVenuePath(slug)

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
        actions={<StatusChip tone={statusTone(status)}>{statusLabel[status]}</StatusChip>}
        id="pb-h"
        title="Visibility"
      />
      <SectionBody className="flex flex-col gap-4">
        <ToggleRow
          checked={status === "ACTIVE"}
          className="items-start py-0"
          description="Turn off to pause new reservations without closing your page."
          disabled
          onCheckedChange={() => undefined}
          title="Accepting bookings"
          titleAddon={<ComingSoonBadge />}
        />
        <div className="flex h-[38px] min-w-0 items-center gap-2 rounded-lg border border-border bg-card pr-1 pl-3">
          <LinkIcon aria-hidden="true" className="size-[15px] shrink-0 text-muted-foreground" />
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
