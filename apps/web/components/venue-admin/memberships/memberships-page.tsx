"use client"

import { Plus } from "lucide-react"

import { Button } from "@workspace/ui/components/button"

import { DiscountCodesCard } from "@/components/venue-admin/memberships/discount-codes-card"
import { DiscountedPricingCard } from "@/components/venue-admin/memberships/discounted-pricing-card"
import { MembershipCategoriesCard } from "@/components/venue-admin/memberships/membership-categories-card"
import { useSelectedVenue } from "@/components/venue-admin/shell/use-selected-venue"
import { ComingSoon, PageHeader } from "@/components/venue-admin/ui"

/** Membership categories, discount codes and member pricing. No backend yet: empty states only. */
function MembershipsPage(): React.JSX.Element {
  const { venue } = useSelectedVenue()

  return (
    <>
      <PageHeader
        actions={
          <ComingSoon>
            <Button
              aria-disabled="true"
              className="h-9 gap-2 rounded-lg px-3.5 text-[13px] font-medium"
              disabled
              type="button"
              variant="outline"
            >
              <Plus className="size-4" />
              Add category
            </Button>
          </ComingSoon>
        }
        description="Discount codes and member pricing by tier."
        eyebrow={venue?.name}
        title="Memberships"
      />

      <MembershipCategoriesCard />
      <DiscountCodesCard />
      <DiscountedPricingCard />
    </>
  )
}

export { MembershipsPage }
