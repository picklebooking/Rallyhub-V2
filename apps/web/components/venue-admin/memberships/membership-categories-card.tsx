import {
  SectionBody,
  SectionCard,
  SectionHeader,
} from "@/components/venue-admin/ui"

/** Category chips. Empty until membership categories have a backend. */
function MembershipCategoriesCard(): React.JSX.Element {
  return (
    <SectionCard aria-labelledby="membership-categories">
      <SectionHeader
        description="Group codes under different pricing tiers, such as Member or Student."
        id="membership-categories"
        title="Categories"
      />
      <SectionBody>
        <p className="text-sm text-muted-foreground">
          No categories yet. Add one to start giving members their own prices.
        </p>
      </SectionBody>
    </SectionCard>
  )
}

export { MembershipCategoriesCard }
