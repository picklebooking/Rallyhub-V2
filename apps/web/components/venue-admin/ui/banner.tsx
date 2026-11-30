import type { ReactNode } from "react"

import { IconTile } from "@/components/venue-admin/ui/icon-tile"

type BannerProps = {
  icon: ReactNode
  /** Omit for a body-only banner (regular-weight muted text). */
  title?: string
  description?: ReactNode
  /** Primary action(s) on the right. */
  actions?: ReactNode
}

/** Soft primary call-out strip (design `.bn`). */
function Banner({ icon, title, description, actions }: BannerProps): React.JSX.Element {
  return (
    <div
      className="flex items-center gap-3.5 rounded-xl border border-primary/20 bg-primary-soft px-4 py-3"
      role="status"
    >
      <IconTile tone="surface">{icon}</IconTile>
      <div className="min-w-0 flex-1">
        {title ? <b className="block font-semibold">{title}</b> : null}
        {description ? (
          <p className="text-[13px] text-muted-foreground">{description}</p>
        ) : null}
      </div>
      {actions}
    </div>
  )
}

export { Banner }
