import { z } from "zod"
import type { SlotState } from "@workspace/shared"
import { cellKey, selectionToItems, type SelectedCell } from "./selection.ts"
/** One entry per venue, so booking at one never drops picks waiting at another. */
const storageKey = (slug: string) => `rallyhub.pending-selection:${slug}`
/** Long enough to sign up and open the verification email. */
const TTL_MS = 2 * 60 * 60 * 1000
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
  /** Rental units per equipment id. */
  equipment: z.record(
    z.string().min(1).max(128),
    z.number().int().positive().max(10_000)
  ),
  openPlay: z.boolean(),
})
const storedSchema = z.object({
  savedAt: z.number(),
  selection: pendingSchema,
})
export type PendingSelection = z.infer<typeof pendingSchema>
/**
 * Keeps the player's picks while they sign in or verify their email. Uses
 * localStorage because the verification link usually opens in a new tab.
 */
export function savePendingSelection(
  selection: PendingSelection,
  nowMs: number = Date.now()
): void {
  try {
    localStorage.setItem(
      storageKey(selection.slug),
      JSON.stringify(storedSchema.parse({ savedAt: nowMs, selection }))
    )
  } catch {
    /* Storage can be denied or full. */
  }
}
export function readPendingSelection(
  slug: string,
  nowMs: number = Date.now()
): PendingSelection | null {
  try {
    const raw = localStorage.getItem(storageKey(slug))
    if (!raw) return null
    const result = storedSchema.safeParse(JSON.parse(raw))
    if (!result.success || nowMs - result.data.savedAt > TTL_MS) return null
    return result.data.selection
  } catch {
    return null
  }
}
/** Drops the picks for the venue and day that were just booked. */
export function clearPendingSelection(
  slug: string,
  date: string,
  nowMs: number = Date.now()
): void {
  try {
    const pending = readPendingSelection(slug, nowMs)
    if (pending && pending.date !== date) return
    localStorage.removeItem(storageKey(slug))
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
  for (const cell of cells) {
    if (live.get(cellKey(cell)) === "available") kept.push(cell)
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
