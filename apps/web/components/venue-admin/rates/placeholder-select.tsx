import { SelectField } from "@/components/venue-admin/rates/select-field"
import { ComingSoon } from "@/components/venue-admin/ui"

/** Disabled select with a "—" value for a setting that has no backend yet. */
function PlaceholderSelect({
  id,
  label,
}: {
  id?: string
  label: string
}): React.JSX.Element {
  return (
    <ComingSoon block>
      <SelectField
        disabled
        id={id}
        label={label}
        options={[{ value: "none", label: "—" }]}
        value="none"
      />
    </ComingSoon>
  )
}

export { PlaceholderSelect }
