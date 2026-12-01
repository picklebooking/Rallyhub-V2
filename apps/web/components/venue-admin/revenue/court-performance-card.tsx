"use client"

import { Skeleton } from "@workspace/ui/components/skeleton"

import {
  ComingSoon,
  ProgressBar,
  SectionCard,
  SectionHeader,
} from "@/components/venue-admin/ui"
import { useCourts } from "@/hooks/venue-admin/use-courts"

function CourtRows({
  venueId,
}: {
  venueId: string | undefined
}): React.JSX.Element {
  const courts = useCourts(venueId)
  const list = courts.data ?? []

  if (!venueId || courts.isPending) {
    return (
      <div className="flex flex-col gap-3 p-5">
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-10 w-full" />
      </div>
    )
  }
  if (list.length === 0) {
    return (
      <p className="px-5 py-8 text-center text-[13px] text-muted-foreground">
        {courts.isError ? "Couldn’t load courts." : "No courts yet."}
      </p>
    )
  }
  return (
    <ul>
      {list.map((court) => (
        <li
          className="flex items-start gap-3 border-b border-border px-5 py-[13px] last:border-b-0"
          key={court.id}
        >
          <div className="min-w-0 flex-1">
            <b className="block font-semibold">{court.name}</b>
            <span className="block text-[12.5px] text-muted-foreground">
              — bookings
            </span>
            <ProgressBar
              className="mt-2"
              label={`${court.name} share of revenue`}
              value={0}
            />
          </div>
          <b className="font-semibold tabular-nums">—</b>
        </li>
      ))}
    </ul>
  )
}

/**
 * Revenue per court. Court names are real; per-court revenue has no backend
 * yet, so bookings and amounts read "—" and the bars stay empty.
 */
function CourtPerformanceCard({
  venueId,
}: {
  venueId: string | undefined
}): React.JSX.Element {
  return (
    <ComingSoon block className="rounded-xl">
      <SectionCard
        aria-labelledby="court-performance-title"
        className="w-full overflow-hidden"
      >
        <SectionHeader
          description="Revenue per court"
          id="court-performance-title"
          title="Court performance"
        />
        <CourtRows venueId={venueId} />
      </SectionCard>
    </ComingSoon>
  )
}

export { CourtPerformanceCard }
