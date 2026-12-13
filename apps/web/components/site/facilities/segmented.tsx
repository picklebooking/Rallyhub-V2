"use client"

import { motion } from "framer-motion"

import { cn } from "@workspace/ui/lib/utils"

/** A row of pill buttons with a highlight that slides to the chosen one. */
function Segmented<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string
  options: readonly { id: T; label: string }[]
  value: T
  onChange: (id: T) => void
}): React.JSX.Element {
  return (
    <div
      aria-label={label}
      className="flex max-w-full gap-1 overflow-x-auto rounded-full bg-muted p-1.5 [scrollbar-width:none]"
      role="group"
    >
      {options.map((option) => (
        <button
          aria-pressed={option.id === value}
          className={cn(
            "relative min-h-11 shrink-0 rounded-full px-4 font-medium whitespace-nowrap transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:ring-inset",
            option.id === value ? "text-background" : "text-muted-foreground"
          )}
          key={option.id}
          onClick={() => onChange(option.id)}
          type="button"
        >
          {option.id === value ? (
            <motion.span
              aria-hidden="true"
              className="absolute inset-0 rounded-full bg-foreground"
              layoutId={label}
              transition={{ type: "spring", stiffness: 420, damping: 34 }}
            />
          ) : null}
          <span className="relative">{option.label}</span>
        </button>
      ))}
    </div>
  )
}

export { Segmented }
