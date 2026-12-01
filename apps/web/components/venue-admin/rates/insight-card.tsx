import { ChevronRight } from "lucide-react"

import { Button } from "@workspace/ui/components/button"

import {
  ComingSoon,
  SectionBody,
  SectionCard,
  SectionHeader,
} from "@/components/venue-admin/ui"

/** No analytics backend yet: designed layout, empty state, disabled link. */
function InsightCard(): React.JSX.Element {
  return (
    <SectionCard aria-labelledby="tip-h">
      <SectionHeader id="tip-h" title="Pricing insight" />
      <SectionBody className="flex flex-col gap-2.5">
        <p className="text-[12.5px] text-muted-foreground">
          Suggestions based on how full your courts are will show up here once
          booking analytics are available.
        </p>
        <ComingSoon className="self-start">
          <Button
            aria-disabled="true"
            className="h-[30px] gap-2 rounded-[7px] px-2.5 text-xs font-medium"
            disabled
            type="button"
            variant="outline"
          >
            See peak hours
            <ChevronRight className="size-[15px]" />
          </Button>
        </ComingSoon>
      </SectionBody>
    </SectionCard>
  )
}

export { InsightCard }
