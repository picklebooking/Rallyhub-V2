import type { ReactNode } from "react"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@workspace/ui/lib/utils"

const statusChipVariants = cva(
  "inline-flex h-6 items-center gap-1.5 rounded-full px-2.5 text-xs font-medium whitespace-nowrap",
  {
    variants: {
      tone: {
        neutral: "bg-tray text-muted-foreground",
        ok: "bg-ok-soft text-ok",
        warn: "bg-warn-soft text-warn",
        bad: "bg-bad-soft text-bad",
        info: "bg-info-soft text-info",
        primary: "bg-primary-soft text-primary-soft-foreground",
      },
    },
    defaultVariants: { tone: "neutral" },
  }
)

type StatusChipProps = VariantProps<typeof statusChipVariants> & {
  children: ReactNode
  /** Hide the leading status dot. */
  noDot?: boolean
  className?: string
}

/** Pill with a leading dot that follows the text colour. */
function StatusChip({
  tone,
  noDot = false,
  className,
  children,
}: StatusChipProps): React.JSX.Element {
  return (
    <span className={cn(statusChipVariants({ tone }), className)}>
      {noDot ? null : (
        <span aria-hidden="true" className="size-1.5 rounded-full bg-current" />
      )}
      {children}
    </span>
  )
}

export { StatusChip }
