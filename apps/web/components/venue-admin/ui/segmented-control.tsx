"use client"

import type { ReactNode } from "react"

import { cn } from "@workspace/ui/lib/utils"

type SegmentedOption<T extends string> = {
  value: T
  label: string
  /** Unbacked option: rendered but not selectable. */
  disabled?: boolean
  /** Shown after the label, e.g. a ComingSoonBadge. */
  addon?: ReactNode
}

type SegmentedControlProps<T extends string> = {
  label: string
  options: readonly SegmentedOption<T>[]
  value: T
  onChange: (value: T) => void
  disabled?: boolean
}

/** Pill-in-a-tray toggle group (design `.seg`). */
function SegmentedControl<T extends string>({
  label,
  options,
  value,
  onChange,
  disabled = false,
}: SegmentedControlProps<T>): React.JSX.Element {
  return (
    <div
      aria-label={label}
      className="inline-flex rounded-[9px] border border-border bg-tray p-[3px]"
      role="group"
    >
      {options.map((option) => {
        const on = option.value === value
        return (
          <button
            aria-pressed={on}
            className={cn(
              "inline-flex h-[30px] items-center gap-1.5 rounded-[7px] px-[13px] text-[13px] font-medium text-muted-foreground transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/40 disabled:cursor-not-allowed disabled:opacity-70",
              on && "bg-card text-foreground shadow-[0_1px_2px_rgb(0_0_0/14%)]"
            )}
            disabled={disabled || option.disabled}
            key={option.value}
            onClick={() => onChange(option.value)}
            type="button"
          >
            {option.label}
            {option.addon}
          </button>
        )
      })}
    </div>
  )
}

export { SegmentedControl }
export type { SegmentedOption }
