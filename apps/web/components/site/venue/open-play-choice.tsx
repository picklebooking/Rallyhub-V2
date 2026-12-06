"use client"

import { useId } from "react"

import { Card } from "@workspace/ui/components/card"
import { Switch } from "@workspace/ui/components/switch"
import { cn } from "@workspace/ui/lib/utils"

type OpenPlayChoiceProps = {
  checked: boolean
  onChange: (checked: boolean) => void
  disabled: boolean
  className?: string
}

/** Opt-in to list this booking as a public Open Play session. */
function OpenPlayChoice({
  checked,
  onChange,
  disabled,
  className,
}: OpenPlayChoiceProps): React.JSX.Element {
  const switchId = useId()
  const descriptionId = useId()
  return (
    <Card
      className={cn(
        "border-2 border-border p-4 shadow-none ring-0 transition-colors sm:p-5",
        checked && "border-primary",
        className
      )}
      size="sm"
    >
      <div className="flex min-h-11 items-center justify-between gap-4">
        <label
          className={cn(
            "grid min-w-0 flex-1 gap-1",
            disabled ? "cursor-not-allowed" : "cursor-pointer"
          )}
          htmlFor={switchId}
        >
          <span className="font-semibold">Open Play</span>
          <span
            className="max-w-[44ch] text-sm text-muted-foreground"
            id={descriptionId}
          >
            List your session so other players can find it and join.
          </span>
        </label>
        <Switch
          aria-describedby={descriptionId}
          checked={checked}
          disabled={disabled}
          id={switchId}
          onCheckedChange={onChange}
        />
      </div>
    </Card>
  )
}

export { OpenPlayChoice }
