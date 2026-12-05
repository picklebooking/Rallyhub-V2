import { Skeleton } from "@workspace/ui/components/skeleton"
import { cn } from "@workspace/ui/lib/utils"

/** Grid of game tickets; shared by the list and its skeleton. */
const OPEN_PLAY_GRID_CLASS =
  "grid [grid-template-columns:repeat(auto-fill,minmax(min(300px,100%),1fr))] gap-3.5 md:gap-5"

/** Placeholder shaped like the Open Play ticket (stub, tear, body). */
function OpenPlayCardSkeleton({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        "flex flex-col rounded-3xl border border-border bg-card",
        className
      )}
    >
      <div className="rounded-t-[23px] bg-muted-deep px-5 py-4">
        <Skeleton className="h-[34px] w-36 rounded-lg" />
      </div>
      <div className="border-t-2 border-dashed border-border" />
      <div className="grid gap-3.5 px-5 pt-4 pb-4.5">
        <div className="grid gap-1.5 py-0.5">
          <Skeleton className="h-6 w-3/4 rounded-lg" />
          <Skeleton className="h-4 w-1/2 rounded-lg" />
        </div>
        <div className="flex gap-1.5">
          {Array.from({ length: 4 }, (_, i) => (
            <Skeleton className="size-[34px] rounded-full" key={i} />
          ))}
        </div>
        <div className="flex items-center justify-between gap-2.5">
          <div className="grid gap-1.5">
            <Skeleton className="h-4 w-28 rounded-lg" />
            <Skeleton className="h-3.5 w-24 rounded-lg" />
          </div>
          <Skeleton className="h-11 w-20 rounded-full" />
        </div>
      </div>
    </div>
  )
}

function OpenPlayGridSkeleton({
  count = 3,
  withDayHeader = false,
}: {
  count?: number
  /** Show a day header bar, as the grouped list does. */
  withDayHeader?: boolean
}) {
  return (
    <div
      aria-busy="true"
      aria-label="Loading games"
      className="grid gap-3"
      role="status"
    >
      {withDayHeader ? (
        <div className="flex items-baseline gap-3 border-b border-border pt-3 pb-2.5">
          <Skeleton className="h-6 w-24 rounded-lg" />
          <Skeleton className="h-4 w-40 rounded-lg" />
        </div>
      ) : null}
      <div className={OPEN_PLAY_GRID_CLASS}>
        {Array.from({ length: count }, (_, i) => (
          <OpenPlayCardSkeleton key={i} />
        ))}
      </div>
    </div>
  )
}

export { OPEN_PLAY_GRID_CLASS, OpenPlayCardSkeleton, OpenPlayGridSkeleton }
