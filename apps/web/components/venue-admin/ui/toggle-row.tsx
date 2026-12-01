"use client"

import type { ReactNode } from "react"
import { useId } from "react"

import { Switch } from "@workspace/ui/components/switch"
import { cn } from "@workspace/ui/lib/utils"

import { ComingSoon } from "@/components/venue-admin/ui/coming-soon"

type ToggleRowProps = {
  title: string
  description?: ReactNode
  checked: boolean
  onCheckedChange: (checked: boolean) => void
  disabled?: boolean
  /** Unbacked switch: shows "Coming soon" on hover or click. Implies disabled. */
  comingSoon?: boolean
  /** Optional chip next to the title. */
  titleAddon?: ReactNode
  className?: string
}

/** Title + helper text on the left, switch on the right. */
function ToggleRow({
  title,
  description,
  checked,
  onCheckedChange,
  disabled = false,
  comingSoon = false,
  titleAddon,
  className,
}: ToggleRowProps): React.JSX.Element {
  const id = useId()
  return (
    <div className={cn("flex items-center gap-3 py-3", className)}>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <label className="font-semibold" htmlFor={id}>
            {title}
          </label>
          {titleAddon}
        </div>
        {description ? (
          <p className="text-[12.5px] text-muted-foreground">{description}</p>
        ) : null}
      </div>
      {comingSoon ? (
        <ComingSoon>
          <Switch
            aria-disabled="true"
            checked={checked}
            disabled
            id={id}
            onCheckedChange={onCheckedChange}
          />
        </ComingSoon>
      ) : (
        <Switch
          checked={checked}
          disabled={disabled}
          id={id}
          onCheckedChange={onCheckedChange}
        />
      )}
    </div>
  )
}

export { ToggleRow }
