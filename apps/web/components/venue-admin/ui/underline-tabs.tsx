"use client"

import { cn } from "@workspace/ui/lib/utils"

import { ComingSoon } from "@/components/venue-admin/ui/coming-soon"

type UnderlineTab<T extends string> = {
  value: T
  label: string
  count?: number
  /** Unbacked tab: rendered but not selectable; hover or click shows "Coming soon". */
  disabled?: boolean
}

type UnderlineTabsProps<T extends string> = {
  label: string
  tabs: readonly UnderlineTab<T>[]
  value: T
  onChange: (value: T) => void
}

/** Underline tab strip with optional count pills (design `.tabs`). */
function UnderlineTabs<T extends string>({
  label,
  tabs,
  value,
  onChange,
}: UnderlineTabsProps<T>): React.JSX.Element {
  return (
    <div
      aria-label={label}
      className="relative flex gap-1 overflow-x-auto overflow-y-hidden shadow-[inset_0_-1px_0_var(--border)] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      role="group"
    >
      {tabs.map((tab) => {
        const on = tab.value === value
        const control = (
          <button
            key={tab.value}
            aria-pressed={on}
            className={cn(
              "flex items-center gap-2 border-b-2 border-transparent px-3.5 py-2.5 font-medium whitespace-nowrap text-muted-foreground outline-none focus-visible:ring-3 focus-visible:ring-ring/40",
              tab.disabled && "cursor-not-allowed opacity-70",
              on &&
                "border-primary font-semibold text-primary-soft-foreground"
            )}
            disabled={tab.disabled}
            onClick={() => onChange(tab.value)}
            type="button"
          >
            {tab.label}
            {tab.count === undefined ? null : (
              <span
                className={cn(
                  "rounded-full bg-tray px-[7px] py-px text-[11.5px] font-medium text-muted-foreground",
                  on && "bg-primary-soft text-primary-soft-foreground"
                )}
              >
                {tab.count}
              </span>
            )}
          </button>
        )
        return tab.disabled ? (
          <ComingSoon key={tab.value}>{control}</ComingSoon>
        ) : (
          control
        )
      })}
    </div>
  )
}

export { UnderlineTabs }
export type { UnderlineTab }
