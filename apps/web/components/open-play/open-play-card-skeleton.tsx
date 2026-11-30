import { Skeleton } from "@workspace/ui/components/skeleton"

/** Placeholder shaped like OpenPlayCard. */
function OpenPlayCardSkeleton() {
  return (
    <div className="grid gap-5 rounded-[26px] border border-border bg-card p-6">
      <div className="flex items-center justify-between gap-2">
        <Skeleton className="h-4 w-28 rounded-lg" />
        <Skeleton className="h-6 w-20 rounded-full" />
      </div>
      <div className="space-y-2">
        <Skeleton className="h-7 w-3/4 rounded-lg" />
        <Skeleton className="h-4 w-1/2 rounded-lg" />
      </div>
      <div className="flex items-center gap-1.5">
        {Array.from({ length: 5 }, (_, i) => (
          <Skeleton className="size-8 rounded-full" key={i} />
        ))}
      </div>
      <div className="flex items-center justify-between gap-3">
        <Skeleton className="h-4 w-24 rounded-lg" />
        <Skeleton className="h-11 w-24 rounded-full" />
      </div>
    </div>
  )
}

function OpenPlayGridSkeleton({ count = 3 }: { count?: number }) {
  return (
    <div
      aria-busy="true"
      aria-label="Loading games"
      className="grid [grid-template-columns:repeat(auto-fill,minmax(300px,1fr))] gap-5"
      role="status"
    >
      {Array.from({ length: count }, (_, i) => (
        <OpenPlayCardSkeleton key={i} />
      ))}
    </div>
  )
}

export { OpenPlayCardSkeleton, OpenPlayGridSkeleton }
