import { Skeleton } from "@workspace/ui/components/skeleton"

/** Placeholder shaped like VenueGridCard (cover, body, tear, footer), so the grid doesn't jump on load. */
function VenueCardSkeleton() {
  return (
    <div className="flex flex-col rounded-3xl border border-border bg-card">
      <div className="p-2 pb-0">
        <Skeleton className="h-[190px] rounded-2xl md:h-[210px]" />
      </div>
      <div className="grid gap-3 px-[18px] pt-3.5 pb-4">
        <div className="grid gap-2">
          <Skeleton className="h-6 w-3/5 rounded-lg" />
          <Skeleton className="h-4 w-2/5 rounded-lg" />
        </div>
        <div className="flex gap-1.5">
          <Skeleton className="h-8 w-[72px] rounded-full" />
          <Skeleton className="h-8 w-[72px] rounded-full" />
          <Skeleton className="h-8 w-[72px] rounded-full" />
        </div>
      </div>
      <div className="mt-auto border-t-2 border-dashed border-border" />
      <div className="flex items-center justify-between gap-3 py-3.5 pr-3.5 pl-[18px]">
        <div className="grid gap-1.5">
          <Skeleton className="h-3 w-10 rounded-lg" />
          <Skeleton className="h-4 w-20 rounded-lg" />
        </div>
        <Skeleton className="h-11 w-[124px] rounded-full" />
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
