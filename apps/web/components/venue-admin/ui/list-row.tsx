import type { ReactNode } from "react"

import { cn } from "@workspace/ui/lib/utils"

type ListRowProps = {
  leading?: ReactNode
  title: ReactNode
  subtitle?: ReactNode
  trailing?: ReactNode
  className?: string
}

/** Row inside a SectionCard: optional icon/avatar, two-line text, trailing slot (design `.li`). */
function ListRow({
  leading,
  title,
  subtitle,
  trailing,
  className,
}: ListRowProps): React.JSX.Element {
  return (
    <div
      className={cn(
        "flex items-center gap-3 border-b border-border px-5 py-[13px] last:border-b-0",
        className
      )}
    >
      {leading}
      <div className="min-w-0 flex-1">
        <b className="block font-semibold">{title}</b>
        {subtitle ? (
          <span className="block text-[12.5px] text-muted-foreground">{subtitle}</span>
        ) : null}
      </div>
      {trailing}
    </div>
  )
}

export { ListRow }
