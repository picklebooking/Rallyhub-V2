import type { ListOpenPlayQuery } from "@workspace/shared"

const MINUTE_MS = 60_000
const WEEK_MS = 7 * 24 * 60 * MINUTE_MS

/**
 * The one Open Play query every home page section shares. `from` is floored to
 * the minute so sections mounting milliseconds apart build the same TanStack
 * Query key and share a single request. Sections slice or filter the result.
 */
function homeOpenPlayQuery(now: Date): ListOpenPlayQuery & { from: string } {
  const from = new Date(Math.floor(now.getTime() / MINUTE_MS) * MINUTE_MS)
  return { from: from.toISOString(), pageSize: 5 }
}

/** True when a game starts before the 7 day cutoff measured from `fromIso`. */
function startsWithinWeek(startsAtIso: string, fromIso: string): boolean {
  return new Date(startsAtIso).getTime() < new Date(fromIso).getTime() + WEEK_MS
}

export { homeOpenPlayQuery, startsWithinWeek }
