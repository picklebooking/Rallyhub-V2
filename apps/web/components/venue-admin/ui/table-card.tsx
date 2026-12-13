import type { ReactNode } from "react"

import { cn } from "@workspace/ui/lib/utils"

import { SectionCard } from "@/components/venue-admin/ui/section-card"

/** Card that scrolls its table horizontally and optionally ends in a pagination footer. */
function TableCard({
  children,
  footer,
  header,
  className,
  label,
}: {
  children: ReactNode
  header?: ReactNode
  footer?: ReactNode
  className?: string
  label: string
}): React.JSX.Element {
  return (
    <SectionCard aria-label={label} className={cn("overflow-hidden", className)}>
      {header}
      {/* relative: keeps screen-reader-only labels inside the scroll area. */}
      <div className="relative overflow-x-auto">{children}</div>
      {footer}
    </SectionCard>
  )
}

/** Add to the `<table>`: `w-full min-w-[780px]`. Last-row borderless and row hover are `TR_CLASS`. */
const TR_CLASS = "group/row [&:last-child>td]:border-b-0 hover:[&>td]:bg-surface-2"

const TH_CLASS =
  "whitespace-nowrap border-b border-border bg-surface-2 px-5 py-[11px] text-left text-[11.5px] font-semibold tracking-[0.05em] text-muted-foreground uppercase"
const TD_CLASS = "border-b border-border px-5 py-[13px] align-middle"

/** Footer row: result summary on the left, pager controls on the right. */
function PaginationBar({
  summary,
  children,
}: {
  summary: ReactNode
  children?: ReactNode
}): React.JSX.Element {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border px-5 py-3 text-[13px] text-muted-foreground">
      <span>{summary}</span>
      {children ? <div className="flex items-center gap-2">{children}</div> : null}
    </div>
  )
}

export { PaginationBar, TableCard, TD_CLASS, TH_CLASS, TR_CLASS }
