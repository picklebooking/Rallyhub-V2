import type { VenueClosure, VenueDashboardCourt } from "@workspace/shared"

import { blockStyleKey, hourLabel, type Timeline } from "./dashboard-view.ts"

type ChipTone = "ok" | "info" | "warn" | "bad" | "neutral"

/** Closures that apply to one court (venue-wide ones apply to all). */
function closuresForCourt(
  closures: readonly VenueClosure[],
  courtId: string
): VenueClosure[] {
  return closures.filter(
    (closure) => closure.scope === "VENUE" || closure.courtIds.includes(courtId)
  )
}

/** What a court is doing right now, as a status chip. */
function courtChip(
  court: VenueDashboardCourt,
  closures: readonly VenueClosure[],
  now: Date | null
): { tone: ChipTone; label: string } {
  if (court.status === "MAINTENANCE")
    return { tone: "warn", label: "Maintenance" }
  if (court.status !== "ACTIVE") return { tone: "neutral", label: "Inactive" }
  if (!now) return { tone: "neutral", label: "—" }
  const t = now.getTime()
  const closedNow = closuresForCourt(closures, court.courtId).some(
    (closure) =>
      Date.parse(closure.startsAt) <= t && t < Date.parse(closure.endsAt)
  )
  if (closedNow) return { tone: "bad", label: "Closed" }
  const inUse = court.blocks.some(
    (block) =>
      Date.parse(block.start) <= t &&
      t < Date.parse(block.end) &&
      blockStyleKey(block.status) !== null
  )
  return inUse
    ? { tone: "info", label: "In use" }
    : { tone: "ok", label: "Free now" }
}

/** Five evenly spaced hour labels across the window, e.g. 6a 10a 2p 6p 10p. */
function timelineTicks(timeline: Timeline): string[] {
  const span = timeline.endHour - timeline.startHour
  return [0, 1, 2, 3, 4].map((i) =>
    hourLabel(timeline.startHour + Math.round((span * i) / 4))
  )
}

/** "6 AM to 10 PM" for the window the timeline covers. */
function windowText(timeline: Timeline): string {
  const text = (hour: number): string => {
    const h = ((hour % 24) + 24) % 24
    return `${h % 12 === 0 ? 12 : h % 12} ${h < 12 ? "AM" : "PM"}`
  }
  return `${text(timeline.startHour)} to ${text(timeline.endHour)}`
}

export { closuresForCourt, courtChip, timelineTicks, windowText }
export type { ChipTone }
