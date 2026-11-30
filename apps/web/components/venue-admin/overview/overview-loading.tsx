import { SectionSkeleton } from "@/components/venue-admin/overview/section-state"
import { SPLIT, THREE } from "@/components/venue-admin/overview/layout"

/** Placeholder with the page's real proportions while the dashboard loads. */
function OverviewLoading(): React.JSX.Element {
  return (
    <div className="flex flex-col gap-5" role="status">
      <span className="sr-only">Loading the overview…</span>
      <div className="grid grid-cols-[repeat(auto-fit,minmax(220px,1fr))] gap-4">
        {[0, 1, 2, 3].map((i) => (
          <SectionSkeleton className="h-[118px]" key={i} label="Loading" />
        ))}
      </div>
      <div className={SPLIT}>
        <SectionSkeleton className="h-80" label="Loading" />
        <SectionSkeleton className="h-80" label="Loading" />
      </div>
      <div className={SPLIT}>
        <SectionSkeleton className="h-72" label="Loading" />
        <SectionSkeleton className="h-72" label="Loading" />
      </div>
      <div className={THREE}>
        <SectionSkeleton className="h-64" label="Loading" />
        <SectionSkeleton className="h-64" label="Loading" />
        <SectionSkeleton className="h-64" label="Loading" />
      </div>
    </div>
  )
}

export { OverviewLoading }
