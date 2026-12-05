import type { VenueDashboardBlock } from "@workspace/shared"

import { blockPlacement, type Timeline } from "./dashboard-view.ts"

type CancelledEvent = {
  key: string
  /** Fractions (0 to 1) of the timeline height. */
  top: number
  span: number
  tone: "ca"
  title: string
  detail: string
}

/**
 * Cancelled bookings as muted calendar events. They only show when the
 * manager asks, never take the court (the API sends them apart from live
 * blocks), and are placed first so a live booking on the same slot is drawn
 * over them.
 */
function cancelledEvents(
  blocks: readonly VenueDashboardBlock[] | undefined,
  timeline: Timeline,
  timezone: string,
  formatRange: (start: string, end: string, timezone: string) => string
): CancelledEvent[] {
  return (blocks ?? []).flatMap((block) => {
    const place = blockPlacement(block, timezone, timeline)
    if (!place) return []
    return [
      {
        key: `cancelled-${block.reference}-${block.start}`,
        top: place.left,
        span: place.width,
        tone: "ca" as const,
        title: block.playerName ?? "Player",
        detail: `${formatRange(block.start, block.end, timezone)} · Cancelled`,
      },
    ]
  })
}

export { cancelledEvents }
export type { CancelledEvent }
