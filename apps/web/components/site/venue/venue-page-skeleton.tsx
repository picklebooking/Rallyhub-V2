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

/** Mirrors the details layout: title row, cover, facts, sections and book card. */
function VenuePageSkeleton() {
  return (
    <div
      aria-busy="true"
      aria-label="Loading venue"
      className="mx-auto max-w-[1280px] space-y-6 px-4 py-6 md:px-8 md:pt-7"
      role="status"
    >
      <Skeleton className="h-4 w-40 rounded-lg" />
      <div className="flex items-center gap-4">
        <Skeleton className="size-14 shrink-0 rounded-2xl md:size-[68px]" />
        <div className="w-full space-y-2.5">
          <Skeleton className="h-9 w-2/3 max-w-md rounded-lg" />
          <Skeleton className="h-4 w-1/3 max-w-xs rounded-lg" />
        </div>
      </div>
      <Skeleton className="h-[240px] w-full rounded-[22px] sm:h-[340px] md:rounded-[28px] lg:h-[420px]" />
      <div className="flex gap-2">
        {Array.from({ length: 3 }, (_, index) => (
          <Skeleton className="h-9 w-28 rounded-full" key={index} />
        ))}
      </div>
      <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="space-y-4">
          <Skeleton className="h-12 w-full rounded-lg" />
          <Skeleton className="h-8 w-1/2 rounded-lg" />
          <Skeleton className="h-32 w-full rounded-2xl" />
        </div>
        <Skeleton className="hidden h-80 rounded-3xl lg:block" />
      </div>
    </div>
  )
}

export { SlotGridSkeleton, VenuePageSkeleton }
