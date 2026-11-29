/** Seats taken as a whole percentage, clamped to 0 to 100. */
function fillPercent(confirmedSeats: number, capacity: number): number {
  if (capacity <= 0) return 0
  return Math.max(0, Math.min(100, Math.round((confirmedSeats / capacity) * 100)))
}

/** "Full" or "3 seats left". */
function seatsLeftLabel(confirmedSeats: number, capacity: number): string {
  const left = Math.max(0, capacity - confirmedSeats)
  if (left === 0) return "Full"
  return `${left} ${left === 1 ? "seat" : "seats"} left`
}

/** Groups games by venue-local date key, keeping the incoming order. */
function groupByDate<T extends { start: string }>(
  games: readonly T[],
  dateOf: (start: string) => string
): { date: string; games: T[] }[] {
  const groups: { date: string; games: T[] }[] = []
  for (const game of games) {
    const date = dateOf(game.start)
    const last = groups[groups.length - 1]
    if (last && last.date === date) last.games.push(game)
    else groups.push({ date, games: [game] })
  }
  return groups
}

export { fillPercent, groupByDate, seatsLeftLabel }
