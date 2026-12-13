import type { PublicCourt } from "@workspace/shared"

type CourtKind = Pick<PublicCourt, "placement" | "isPremium">
type CourtFilter = "all" | "indoor" | "outdoor" | "premium"

function matchesCourtFilter(
  court: CourtKind | undefined,
  filter: CourtFilter
): boolean {
  if (filter === "all") return true
  if (filter === "premium") return court?.isPremium === true
  return court?.placement === filter.toUpperCase()
}

/** The filters worth showing: each must match some courts but not all. */
function courtFilters(courts: readonly CourtKind[]): CourtFilter[] {
  const useful = (["indoor", "outdoor", "premium"] as const).filter(
    (filter) => {
      const count = courts.filter((c) => matchesCourtFilter(c, filter)).length
      return count > 0 && count < courts.length
    }
  )
  return useful.length ? ["all", ...useful] : []
}

export { courtFilters, matchesCourtFilter }
export type { CourtFilter }
