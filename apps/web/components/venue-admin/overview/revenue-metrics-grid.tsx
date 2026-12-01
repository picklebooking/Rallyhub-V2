import { ComingSoon } from "@/components/venue-admin/ui"

const METRICS = [
  "Revenue per court hour",
  "Repeat player rate",
  "Average player value",
  "Cancellation rate",
] as const

/** Per-hour and per-player revenue metrics. No reports back them yet, so each reads "—". */
function RevenueMetricsGrid(): React.JSX.Element {
  return (
    <ComingSoon block className="mt-4">
      <dl className="grid w-full grid-cols-2 gap-3.5 border-t border-border pt-4">
        {METRICS.map((metric) => (
          <div key={metric}>
            <dt className="text-xs text-muted-foreground">{metric}</dt>
            <dd className="font-heading text-lg font-semibold text-muted-foreground tabular-nums">
              —
            </dd>
          </div>
        ))}
      </dl>
    </ComingSoon>
  )
}

export { RevenueMetricsGrid }
