import { z } from "zod"
import type { SlotState } from "@workspace/shared"
import {
  cellKey,
  overlapsSelection,
  selectionToItems,
  type SelectedCell,
} from "./selection.ts"
const KEY = "rallyhub.pending-selection"
const pendingSchema = z.object({
  slug: z
    .string()
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)
    .max(63),
  date: z.iso.date(),
  cells: z
    .array(
      z.object({
        courtId: z.string().min(1).max(128),
        start: z.iso.datetime({ offset: true }),
      })
    )
    .max(480),
})
export function savePendingSelection(
  slug: string,
  date: string,
  cells: SelectedCell[]
): void {
  try {
    sessionStorage.setItem(
      KEY,
      JSON.stringify(pendingSchema.parse({ slug, date, cells }))
    )
  } catch {
    /* Storage can be denied or full. */
  }
}
export function readPendingSelection(): {
  slug: string
  date: string
  cells: SelectedCell[]
} | null {
  try {
    const raw = sessionStorage.getItem(KEY)
    if (!raw) return null
    const result = pendingSchema.safeParse(JSON.parse(raw))
    return result.success ? result.data : null
  } catch {
    return null
  }
}
export function clearPendingSelection(): void {
  try {
    sessionStorage.removeItem(KEY)
  } catch {
    /* Optional client storage. */
  }
}
type SelectionAvailability = {
  timezone: string
  courts: {
    courtId: string
    name: string
    slots: { start: string; state: SlotState }[]
  }[]
}
export function reconcileSelection(
  cells: SelectedCell[],
  availability: SelectionAvailability
): { cells: SelectedCell[]; dropped: string[] } {
  const kept: SelectedCell[] = []
  const dropped: string[] = []
  const live = new Map(
    availability.courts.flatMap((court) =>
      court.slots.map(
        (slot) =>
          [
            cellKey({ courtId: court.courtId, start: slot.start }),
            slot.state,
          ] as const
      )
    )
  )
  for (const cell of [...cells].sort(
    (a, b) => Date.parse(a.start) - Date.parse(b.start)
  )) {
    if (
      live.get(cellKey(cell)) === "available" &&
      !overlapsSelection(kept, cell) &&
      !kept.some(
        (other) =>
          other.courtId === cell.courtId &&
          Date.parse(other.start) === Date.parse(cell.start)
      )
    )
      kept.push(cell)
    else {
      const name =
        availability.courts.find((c) => c.courtId === cell.courtId)?.name ??
        "Court"
      dropped.push(
        `${name} · ${new Intl.DateTimeFormat("en-PH", { timeZone: availability.timezone, hour: "numeric", minute: "2-digit" }).format(new Date(cell.start))}`
      )
    }
  }
  return { cells: kept, dropped }
}
export function canOfferOpenPlay(
  cells: SelectedCell[],
  rules: { minDurationHours: number; maxDurationHours: number }
): boolean {
  const selection = selectionToItems(cells, rules)
  return selection.errors.length === 0 && selection.items.length === 1
}
