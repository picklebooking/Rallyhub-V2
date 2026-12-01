import { Skeleton } from "@workspace/ui/components/skeleton"

function SlotGridSkeleton() {
  return (
    <div
      aria-busy="true"
      aria-label="Loading court times"
      className="space-y-5 px-4 py-6"
      role="status"
    >
      <div className="flex gap-2 overflow-hidden">
        {Array.from({ length: 6 }, (_, index) => (
          <Skeleton className="h-14 w-16 shrink-0 rounded-2xl" key={index} />
        ))}
      </div>
      <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 md:grid-cols-6">
        {Array.from({ length: 18 }, (_, index) => (
          <Skeleton className="h-11 rounded-xl" key={index} />
        ))}
      </div>
    </div>
  )
}

function VenuePageSkeleton() {
  return (
    <div
      aria-busy="true"
      aria-label="Loading venue"
      className="mx-auto max-w-[1280px] space-y-6 px-4 py-6 md:px-8"
      role="status"
    >
      <Skeleton className="h-[260px] w-full rounded-3xl md:h-[340px]" />
      <div className="space-y-3">
        <Skeleton className="h-9 w-2/3 max-w-md rounded-lg" />
        <Skeleton className="h-4 w-1/3 max-w-xs rounded-lg" />
      </div>
      <SlotGridSkeleton />
    </div>
  )
}

export { SlotGridSkeleton, VenuePageSkeleton }
