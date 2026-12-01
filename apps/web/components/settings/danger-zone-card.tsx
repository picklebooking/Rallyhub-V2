import { Button } from "@workspace/ui/components/button"

import {
  ComingSoon,
  SectionBody,
  SectionCard,
  SectionHeader,
} from "@/components/venue-admin/ui"

function DangerZoneCard(): React.JSX.Element {
  return (
    <SectionCard
      aria-labelledby="dz-h"
      className="border-bad/40"
      id="danger"
    >
      <div className="[&_h2]:text-bad">
        <SectionHeader id="dz-h" title="Danger zone" />
      </div>
      <SectionBody className="flex flex-col gap-3">
        <p className="text-[13px] text-muted-foreground">
          Closing a venue cancels future bookings and removes it from search.
          Past records are kept.
        </p>
        <ComingSoon className="self-start">
          <Button
            aria-disabled="true"
            className="h-9 rounded-lg border-bad/40 text-bad"
            disabled
            type="button"
            variant="outline"
          >
            Close this venue
          </Button>
        </ComingSoon>
      </SectionBody>
    </SectionCard>
  )
}

export { DangerZoneCard }
