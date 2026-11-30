import { Skeleton } from "@workspace/ui/components/skeleton"

/** Placeholder shaped like VenueGridCard, so the grid doesn't jump on load. */
function VenueCardSkeleton() {
  return (
    <div className="flex flex-col overflow-hidden rounded-3xl border border-border bg-card">
      <div className="p-2 pb-0">
        <Skeleton className="h-[190px] rounded-2xl md:h-[210px]" />
      </div>
      <div className="flex flex-col gap-3 p-4 pt-3 md:p-5 md:pt-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 flex-1 space-y-2">
            <Skeleton className="h-6 w-3/5 rounded-lg" />
            <Skeleton className="h-4 w-2/5 rounded-lg" />
          </div>
          <Skeleton className="h-9 w-16 rounded-lg" />
        </div>
        <div className="flex gap-1.5">
          <Skeleton className="h-8 w-16 rounded-full" />
          <Skeleton className="h-8 w-16 rounded-full" />
          <Skeleton className="h-8 w-16 rounded-full" />
        </div>
        <div className="mt-1 flex items-center justify-between border-t border-border pt-3">
          <Skeleton className="h-4 w-32 rounded-lg" />
          <Skeleton className="h-9 w-24 rounded-full" />
        </div>
      </div>
    </div>
  )
}

function VenueGridSkeleton({
  count = 6,
  className,
}: {
  count?: number
  className?: string
}) {
  return (
    <div
      aria-busy="true"
      aria-label="Loading venues"
      className={
        className ??
        "grid [grid-template-columns:repeat(auto-fill,minmax(300px,1fr))] gap-5"
      }
      role="status"
    >
      {Array.from({ length: count }, (_, i) => (
        <VenueCardSkeleton key={i} />
      ))}
    </div>
  )
}

export { VenueCardSkeleton, VenueGridSkeleton }
