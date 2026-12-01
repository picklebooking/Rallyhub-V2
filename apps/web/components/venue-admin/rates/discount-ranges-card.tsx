import { Plus } from "lucide-react"

import { Button } from "@workspace/ui/components/button"

import { EmptyBlock } from "@/components/venue-admin/rates/empty-block"
import {
  ComingSoon,
  SectionBody,
  SectionCard,
  SectionHeader,
} from "@/components/venue-admin/ui"

/** Date-ranged promo pricing (max 15 days each). Not backed yet, so it starts empty. */
function DiscountRangesCard(): React.JSX.Element {
  return (
    <SectionCard aria-labelledby="disc-h">
      <SectionHeader
        description="Special pricing for specific dates, up to 15 days each."
        id="disc-h"
        title="Discount date ranges"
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
                Add range
              </Button>
            </ComingSoon>
          }
          description="Add one to run a holiday or low-season promo."
          title="No discount ranges"
        />
      </SectionBody>
    </SectionCard>
  )
}

export { DiscountRangesCard }
