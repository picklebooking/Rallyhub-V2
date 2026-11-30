import type { ReactNode } from "react"

import { IconTile } from "@/components/venue-admin/ui"

/**
 * Card header with a leading icon tile (design `.ch` with `.ico`). SectionHeader has no
 * leading slot, so this mirrors its spacing.
 */
function MethodHeader({
  id,
  icon,
  tone,
  title,
  description,
  actions,
}: {
  id: string
  icon: ReactNode
  tone?: React.ComponentProps<typeof IconTile>["tone"]
  title: string
  description: string
  actions?: ReactNode
}): React.JSX.Element {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-5 py-4">
      <div className="flex min-w-0 items-center gap-3">
        <IconTile tone={tone}>{icon}</IconTile>
        <div className="min-w-0">
          <h2 className="font-heading text-[15px] leading-[1.3] font-semibold" id={id}>
            {title}
          </h2>
          <p className="mt-0.5 text-[12.5px] text-muted-foreground">
            {description}
          </p>
        </div>
      </div>
      {actions}
    </div>
  )
}

export { MethodHeader }
