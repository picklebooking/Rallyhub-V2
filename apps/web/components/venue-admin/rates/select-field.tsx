"use client"

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@workspace/ui/components/select"
import { cn } from "@workspace/ui/lib/utils"

import { ComingSoonBadge } from "@/components/venue-admin/ui"

type SelectOption = {
  value: string
  label: string
  /** Not backed yet: shown with a badge and cannot be picked. */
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
            {option.comingSoon ? <ComingSoonBadge className="ml-2" /> : null}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}

export { SelectField }
export type { SelectOption }
