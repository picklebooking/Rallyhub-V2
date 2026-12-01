"use client"

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@workspace/ui/components/select"
import { cn } from "@workspace/ui/lib/utils"

type SelectOption = {
  value: string
  label: string
  /** Not backed yet: shown with a "Coming soon" note and cannot be picked. */
  comingSoon?: boolean
}

type SelectFieldProps = {
  id?: string
  label: string
  value: string
  options: SelectOption[]
  onChange?: (value: string) => void
  disabled?: boolean
  invalid?: boolean
  className?: string
}

/** The design's 38px input-styled select, built on the shared Select. */
function SelectField({
  id,
  label,
  value,
  options,
  onChange,
  disabled = false,
  invalid = false,
  className,
}: SelectFieldProps): React.JSX.Element {
  return (
    <Select disabled={disabled} onValueChange={onChange} value={value}>
      <SelectTrigger
        aria-disabled={disabled || undefined}
        aria-invalid={invalid || undefined}
        aria-label={id ? undefined : label}
        className={cn(
          "w-full rounded-lg border-border bg-card px-3 font-normal data-[size=default]:h-[38px]",
          className
        )}
        id={id}
      >
        <SelectValue />
      </SelectTrigger>
      <SelectContent className="site-theme font-workspace max-h-72">
        {options.map((option) => (
          <SelectItem
            disabled={option.comingSoon}
            key={option.value}
            value={option.value}
          >
            {option.label}
            {option.comingSoon ? (
              <span className="ml-2 text-xs text-muted-foreground">
                Coming soon
              </span>
            ) : null}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}

export { SelectField }
export type { SelectOption }
