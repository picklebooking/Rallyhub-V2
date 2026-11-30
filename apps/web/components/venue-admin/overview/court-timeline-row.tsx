import type { VenueClosure, VenueDashboardCourt } from "@workspace/shared"

import { cn } from "@workspace/ui/lib/utils"

import { StatusChip } from "@/components/venue-admin/ui"
import { STATUS_TEXT } from "@/components/venue-admin/block-style"
import {
  blockPlacement,
  blockStyleKey,
  formatRange,
  type BlockStyleKey,
  type Timeline,
} from "@/lib/venue-admin/dashboard-view"
import { closuresForCourt, courtChip } from "@/lib/venue-admin/overview-courts"

const BAR: Record<BlockStyleKey, string> = {
  confirmed: "bg-ok",
  submitted: "bg-info",
  unpaid: "bg-warn-bar",
}

type Segment = {
  key: string
  label: string
  className: string
  left: number
  width: number
}

function segmentsFor(
  court: VenueDashboardCourt,
  closures: readonly VenueClosure[],
  timeline: Timeline,
  timezone: string
): Segment[] {
  const segments: Segment[] = []
  for (const block of court.blocks) {
    const style = blockStyleKey(block.status)
    const place = blockPlacement(block, timezone, timeline)
    if (!style || !place) continue
    segments.push({
      key: `${block.reference}-${block.start}`,
      label: `${block.playerName ?? "Player"}, ${formatRange(block.start, block.end, timezone)}, ${STATUS_TEXT[style]}`,
      className: BAR[style],
      ...place,
    })
  }
  for (const closure of closuresForCourt(closures, court.courtId)) {
    const place = blockPlacement(
      { start: closure.startsAt, end: closure.endsAt },
      timezone,
      timeline
    )
    if (!place) continue
    segments.push({
      key: `closure-${closure.id}`,
      label: `Closed, ${formatRange(closure.startsAt, closure.endsAt, timezone)}`,
      className: "bg-bad",
      ...place,
    })
  }
  return segments
}

/** One court: name, day timeline with a "now" marker, and a live status chip. */
function CourtTimelineRow({
  court,
  closures,
  timeline,
  timezone,
  now,
  nowAt,
}: {
  court: VenueDashboardCourt
  closures: readonly VenueClosure[]
  timeline: Timeline
  timezone: string
  now: Date | null
  nowAt: number | null
}): React.JSX.Element {
  const chip = courtChip(court, closures, now)
  const active = court.status === "ACTIVE"
  return (
    <div className="flex items-center gap-3.5">
      <div className="w-24 shrink-0">
        <b className="block truncate font-semibold">{court.name}</b>
        {active ? null : (
          <div className="text-[12.5px] text-muted-foreground">
            {court.status === "MAINTENANCE" ? "Maintenance" : "Inactive"}
          </div>
        )}
      </div>
      <div className="relative h-[26px] min-w-0 flex-1 rounded-md border border-border bg-tray">
        {active
          ? segmentsFor(court, closures, timeline, timezone).map((segment) => (
              <i
                aria-label={segment.label}
                className={cn(
                  "absolute inset-y-0.5 rounded-[4px]",
                  segment.className
                )}
                key={segment.key}
                role="img"
                style={{
                  left: `${segment.left * 100}%`,
                  width: `${segment.width * 100}%`,
                }}
                title={segment.label}
              />
            ))
          : null}
        {active && nowAt !== null ? (
          <span
            aria-hidden="true"
            className="absolute -inset-y-1 w-0.5 bg-bad"
            style={{ left: `${nowAt * 100}%` }}
          />
        ) : null}
      </div>
      <div className="flex w-[84px] shrink-0 justify-end">
        <StatusChip tone={chip.tone}>{chip.label}</StatusChip>
      </div>
    </div>
  )
}

export { CourtTimelineRow }
