import { Plus } from "lucide-react"

import { Button } from "@workspace/ui/components/button"

import { EmptyBlock } from "@/components/venue-admin/rates/empty-block"
import {
  ComingSoon,
  SectionBody,
  SectionCard,
  SectionHeader,
} from "@/components/venue-admin/ui"

/** Per-time-range booking lengths. Not backed yet, so it starts empty. */
function DurationRulesCard(): React.JSX.Element {
  return (
    <SectionCard aria-labelledby="dur-h">
      <SectionHeader
        description="Set how long players can book for different parts of the day."
        id="dur-h"
        title="Duration rules"
      />
      <SectionBody>
        <EmptyBlock
          action={
            <ComingSoon>
              <Button
                aria-disabled="true"
                className="h-[30px] gap-2 rounded-[7px] px-2.5 text-xs font-medium"
                disabled
                type="button"
                variant="outline"
              >
                <Plus className="size-[15px]" />
                Add time range
              </Button>
            </ComingSoon>
          }
          description="Until you add one, the shortest and longest booking above apply all day."
          title="No time ranges"
        />
      </SectionBody>
    </SectionCard>
  )
}

export { DurationRulesCard }
