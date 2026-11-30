import { Switch } from "@workspace/ui/components/switch"

import { ComingSoonBadge } from "@/components/venue-admin/ui"

/** Unbacked on/off control: badge plus a disabled switch. */
function DisabledToggle({ label }: { label: string }): React.JSX.Element {
  return (
    <div className="flex items-center gap-2.5">
      <ComingSoonBadge />
      <Switch aria-disabled="true" aria-label={label} disabled />
    </div>
  )
}

export { DisabledToggle }
