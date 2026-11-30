import type { ReactNode } from "react"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@workspace/ui/lib/utils"

const iconTileVariants = cva(
  "grid size-8 shrink-0 place-items-center rounded-lg [&_svg]:size-[18px]",
  {
    variants: {
      tone: {
        primary: "bg-primary-soft text-primary-soft-foreground",
        ok: "bg-ok-soft text-ok",
        warn: "bg-warn-soft text-warn",
        info: "bg-info-soft text-info",
        bad: "bg-bad-soft text-bad",
        surface: "bg-card text-primary-soft-foreground",
      },
    },
    defaultVariants: { tone: "primary" },
  }
)

type IconTileProps = VariantProps<typeof iconTileVariants> & {
  children: ReactNode
  className?: string
}

/** The 32px rounded square that holds an icon next to a stat or list row. */
function IconTile({ tone, className, children }: IconTileProps): React.JSX.Element {
  return (
    <span aria-hidden="true" className={cn(iconTileVariants({ tone }), className)}>
      {children}
    </span>
  )
}

export { IconTile, iconTileVariants }
