import type { ReservationItemRequest } from "@workspace/shared"

export type SelectedCell = { courtId: string; start: string }
export function cellKey(cell: SelectedCell): string {
  return `${cell.courtId}|${cell.start}`
}

function sameCell(a: SelectedCell, b: SelectedCell): boolean {
  return a.courtId === b.courtId && Date.parse(a.start) === Date.parse(b.start)
}

export function overlapsSelection(
  cells: readonly SelectedCell[],
  cell: SelectedCell
): boolean {
  return cells.some((other) => {
    const distance = Math.abs(Date.parse(other.start) - Date.parse(cell.start))
    return (
      other.courtId === cell.courtId && distance > 0 && distance < 3_600_000
    )
  })
}

/** Greedy earliest-first reconciliation also removes duplicate instants. */
export function nonOverlappingSelection(
  cells: readonly SelectedCell[]
): SelectedCell[] {
  const kept: SelectedCell[] = []
  for (const cell of [...cells].sort(
    (a, b) => Date.parse(a.start) - Date.parse(b.start)
  )) {
    if (
      !kept.some((other) => sameCell(other, cell)) &&
      !overlapsSelection(kept, cell)
    )
      kept.push(cell)
  }
  return kept
}
export function toggleCell(
  cells: SelectedCell[],
  cell: SelectedCell
): SelectedCell[] {
  if (cells.some((other) => sameCell(other, cell)))
    return cells.filter((other) => !sameCell(other, cell))
  return overlapsSelection(cells, cell) ? cells : [...cells, cell]
}

/** Compare instants, preserving each server-provided ISO string for the request. */
export function selectionToItems(
  cells: SelectedCell[],
  rules: { minDurationHours: number; maxDurationHours: number }
): { items: ReservationItemRequest[]; errors: string[] } {
  const items: ReservationItemRequest[] = []
  const errors: string[] = []
  const { minDurationHours: min, maxDurationHours: max } = rules
  if (!Number.isInteger(min) || !Number.isInteger(max) || min < 1 || max < min)
    return { items, errors: ["Booking duration settings are unavailable."] }
  const byCourt = new Map<string, SelectedCell[]>()
  const seen = new Set<string>()
  for (const cell of cells) {
    if (!cell.courtId || !Number.isFinite(Date.parse(cell.start))) {
      errors.push("A selected time is invalid. Select it again.")
      continue
    }
    const key = `${cell.courtId}|${Date.parse(cell.start)}`
    if (seen.has(key)) continue
    seen.add(key)
    byCourt.set(cell.courtId, [...(byCourt.get(cell.courtId) ?? []), cell])
  }
  const addRun = (run: SelectedCell[]) => {
    const chunks = Math.ceil(run.length / max)
    if (run.length < chunks * min) {
      errors.push(
        `Select at least ${min} consecutive hours per booking on this court.`
      )
      return
    }
    let offset = 0
    for (let remaining = chunks; remaining > 0; remaining--) {
      const durationHours = Math.min(
        max,
        run.length - offset - (remaining - 1) * min
      )
      items.push({ ...run[offset]!, durationHours })
      offset += durationHours
    }
  }
  for (const group of byCourt.values()) {
    let run: SelectedCell[] = []
    for (const cell of nonOverlappingSelection(group)) {
      if (
        run.length &&
        Date.parse(cell.start) - Date.parse(run.at(-1)!.start) !== 3_600_000
      ) {
        addRun(run)
        run = []
      }
      run.push(cell)
    }
    if (run.length) addRun(run)
  }
  return { items, errors }
}
