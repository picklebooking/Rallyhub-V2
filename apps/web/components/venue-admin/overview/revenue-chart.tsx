import type { VenueDashboardResponse } from "@workspace/shared"

import { cn } from "@workspace/ui/lib/utils"

import { formatPrice, sumPrices } from "@/lib/booking/money"
import { compactAmount, revenueBars } from "@/lib/venue-admin/dashboard-view"

const BAR_AREA = 128

function RevenueChart({
  date,
  revenueByDay,
}: {
  date: string
  revenueByDay: VenueDashboardResponse["revenueByDay"]
}) {
  const bars = revenueBars(revenueByDay, date)
  const total = sumPrices(revenueByDay.map((day) => day.revenue))

  return (
    <section
      aria-labelledby="revenue-heading"
      className="rounded-[24px] border border-border bg-card p-5 md:p-6"
    >
      <h2
        className="font-heading text-xl font-semibold tracking-[-0.02em]"
        id="revenue-heading"
      >
        Revenue, last 7 days
      </h2>
      <p className="mt-3 font-heading text-[24px] leading-none font-semibold tracking-[-0.02em] tabular-nums">
        {formatPrice(total)}
      </p>
      <ol className="mt-5 flex items-end gap-2.5">
        {bars.map((bar) => (
          <li
            aria-label={`${bar.date}: ${formatPrice(bar.revenue)}`}
            className="flex flex-1 flex-col items-center justify-end gap-1.5"
            key={bar.date}
          >
            <span
              className={cn(
                "text-[11px] font-medium tabular-nums",
                bar.isSelected ? "text-primary" : "text-muted-foreground"
              )}
            >
              {compactAmount(bar.revenue)}
            </span>
            <div
              className="flex w-full items-end"
              style={{ height: BAR_AREA }}
            >
              <div
                className={cn(
                  "w-full rounded-t-lg rounded-b-sm",
                  bar.isSelected ? "bg-primary" : "bg-primary/25"
                )}
                style={{ height: Math.max(4, (bar.heightPct / 100) * BAR_AREA) }}
              />
            </div>
            <span
              className={cn(
                "text-[11px] font-medium",
                bar.isSelected ? "text-primary" : "text-faint-foreground"
              )}
            >
              {bar.label}
            </span>
          </li>
        ))}
      </ol>
    </section>
  )
}

export { RevenueChart }
