import type { ReactNode } from "react"

import { SectionCard } from "@/components/venue-admin/ui/section-card"
import { IconTile } from "@/components/venue-admin/ui/icon-tile"

type StatCardProps = {
  label: string
  value: ReactNode
  icon: ReactNode
  tone?: React.ComponentProps<typeof IconTile>["tone"]
  /** Sparkline or other visual aligned to the right of the value. */
  trailing?: ReactNode
  /** Small line under the value; may include a delta. */
  footnote?: ReactNode
  /** Extra block between value and footnote (e.g. a progress bar). */
  children?: ReactNode
  badge?: ReactNode
}

/** KPI tile: label + icon, big Poppins value, footnote (design `.kpi`). */
function StatCard({
  label,
  value,
  icon,
  tone,
  trailing,
  footnote,
  children,
  badge,
}: StatCardProps): React.JSX.Element {
  return (
    <SectionCard className="flex flex-col gap-3 px-5 py-[18px]">
      <div className="flex items-center justify-between text-[13px] font-medium text-muted-foreground">
        <span className="flex items-center gap-2">
          {label}
          {badge}
        </span>
        <IconTile tone={tone}>{icon}</IconTile>
      </div>
      <div className="flex items-end justify-between">
        <div className="font-heading text-[28px] leading-none font-semibold tracking-[-0.02em]">
          {value}
        </div>
        {trailing}
      </div>
      {children}
      {footnote ? (
        <div className="flex items-center gap-2 text-[12.5px] text-muted-foreground">
          {footnote}
        </div>
      ) : null}
    </SectionCard>
  )
}

/** Grid wrapper: auto-fit columns of at least 220px. */
function StatGrid({
  children,
  label,
}: {
  children: ReactNode
  label: string
}): React.JSX.Element {
  return (
    <section
      aria-label={label}
      className="grid grid-cols-[repeat(auto-fit,minmax(220px,1fr))] gap-4"
    >
      {children}
    </section>
  )
}

export { StatCard, StatGrid }
