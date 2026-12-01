import { Switch } from "@workspace/ui/components/switch"

import { ComingSoon } from "@/components/venue-admin/ui"

/** Unbacked on/off control: a disabled switch that shows "Coming soon". */
function DisabledToggle({ label }: { label: string }): React.JSX.Element {
  return (
    <ComingSoon>
      <Switch aria-disabled="true" aria-label={label} disabled />
    </ComingSoon>
  )
}

export { DisabledToggle }
