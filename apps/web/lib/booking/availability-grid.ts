import type { SelectedCell } from "./selection"

export type GridState = {
  day: number
  selected: SelectedCell[]
  showPast: boolean
}

export type CellState =
  | "held"
  | "past"
  | "booked"
  | "closed"
  | "openplay"
  | "available"

/** Demo helpers retained only for preview/gallery fixtures until their removal. */
export type LegacyGridState = {
  day: number
  selected: string[]
  showPast: boolean
}

export type RowTag = "Now" | "Morning" | "Afternoon" | "Evening" | null

export type GridRow = {
  hour: number
  label: string
  tag: RowTag
  isPast: boolean
  groupStart: boolean
}

export type BuildRowsArgs = {
  openHour: number
  closeHour: number
  isToday: boolean
  nowHour: number
  showPast: boolean
}

export function slotKey(court: number, hour: number): string {
  return `${court}|${hour}`
}

export function formatHour(hour: number): string {
  const h24 = ((hour % 24) + 24) % 24
  const suffix = h24 < 12 ? "AM" : "PM"
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12
  return `${h12} ${suffix}`
}

function tagFor(hour: number, isToday: boolean, isNow: boolean): RowTag {
  if (isNow) return "Now"
  if (hour === 6) return "Morning"
  if (hour === 12) return "Afternoon"
  if (hour === 17 && !isToday) return "Evening"
  return null
}

export function buildRows(args: BuildRowsArgs): GridRow[] {
  const { openHour, closeHour, isToday, nowHour, showPast } = args
  const rows: GridRow[] = []
  for (let hour = openHour; hour <= closeHour; hour++) {
    const isPast = isToday && hour < nowHour
    if (isPast && !showPast) continue
    rows.push({
      hour,
      label: `${formatHour(hour)} – ${formatHour(hour + 1)}`,
      tag: tagFor(hour, isToday, isToday && hour === nowHour),
      isPast,
      groupStart: hour === 12 || hour === 17,
    })
  }
  return rows
}

export function hiddenPastCount(args: BuildRowsArgs): number {
  return args.showPast ? 0 : pastCount(args)
}

/** Past rows for today, regardless of showPast. */
export function pastCount(args: BuildRowsArgs): number {
  if (!args.isToday) return 0
  let count = 0
  for (let hour = args.openHour; hour <= args.closeHour; hour++) {
    if (hour < args.nowHour) count++
  }
  return count
}

export function toggleSlot(
  state: LegacyGridState,
  key: string
): LegacyGridState {
  const selected = state.selected.includes(key)
    ? state.selected.filter((k) => k !== key)
    : [...state.selected, key]
  return { ...state, selected }
}

export function pickDay(state: LegacyGridState, day: number): LegacyGridState {
  return { ...state, day, selected: [], showPast: false }
}

export function summarizeSelection(
  selected: string[],
  courtNames: string[]
): { count: number; detail: string } {
  const byCourt = new Map<number, number[]>()
  let count = 0
  for (const key of new Set(selected)) {
    const [c, h] = key.split("|").map(Number)
    if (
      c === undefined ||
      h === undefined ||
      Number.isNaN(c) ||
      Number.isNaN(h)
    )
      continue
    byCourt.set(c, [...(byCourt.get(c) ?? []), h])
    count++
  }
  const detail = [...byCourt.keys()]
    .sort((a, b) => a - b)
    .map((c) => {
      const hours = (byCourt.get(c) ?? []).sort((a, b) => a - b)
      return `${courtNames[c] ?? `Court ${c + 1}`} · ${hours.map(formatHour).join(", ")}`
    })
    .join("  ·  ")
  return { count, detail }
}
