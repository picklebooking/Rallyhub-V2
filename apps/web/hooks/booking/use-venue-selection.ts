"use client"
import { useEffect, useRef, useState } from "react"
import type { PublicVenueResponse } from "@workspace/shared"
import { useVenueAvailability } from "@/hooks/public/use-venue-availability"
import {
  addDaysIso,
  buildVenueDateRail,
  railDayForIso,
} from "@/lib/booking/dates"
import {
  readPendingSelection,
  reconcileSelection,
  type PendingSelection,
} from "@/lib/booking/pending-selection"
import {
  selectionToItems,
  toggleCell,
  type SelectedCell,
} from "@/lib/booking/selection"
import { formatPrice, sumPrices } from "@/lib/booking/money"
import { bookableDate } from "@/lib/booking/day-link"
export function useVenueSelection(
  venue: PublicVenueResponse,
  nowMs: number,
  initialDate?: string,
  resume = false
) {
  const days = buildVenueDateRail(
    new Date(nowMs),
    venue.timezone,
    Math.min(14, venue.horizonDays + 1)
  )
  const today = days[0]!.iso
  const lastBookable = addDaysIso(today, venue.horizonDays)
  const [dateIso, setDateIso] = useState(() =>
    bookableDate(initialDate, today, lastBookable)
  )
  // -1 when the picked date is outside the 14-day rail (chosen from the calendar).
  const dayIndex = days.findIndex((d) => d.iso === dateIso)
  const outOfWindow = dateIso < today || dateIso > lastBookable
  const [selection, setSelection] = useState<SelectedCell[]>([])
  const [resumeNotice, setResumeNotice] = useState<string | null>(null)
  /** Picks brought back after sign-in; the rental and Open Play hooks apply their part. */
  const [restoredPicks, setRestoredPicks] = useState<PendingSelection | null>(
    null
  )
  const restored = useRef(false)
  const day = days[dayIndex] ?? railDayForIso(dateIso, today)
  const availability = useVenueAvailability(
    venue.slug,
    outOfWindow ? "" : day.iso
  )
  const refetch = availability.refetch
  useEffect(() => {
    if (!resume || restored.current) return
    const pending = readPendingSelection()
    if (!pending || pending.slug !== venue.slug || pending.date !== day.iso)
      return
    let cancelled = false
    // Always validate against a fresh response after authentication, even if cached.
    void refetch({ cancelRefetch: false }).then((result) => {
      if (cancelled) return
      if (result.isError || !result.data) {
        setResumeNotice(
          "Couldn't restore your selection. Check availability and select your times again."
        )
        return
      }
      const reconciled = reconcileSelection(pending.cells, result.data)
      restored.current = true
      setSelection(reconciled.cells)
      setRestoredPicks(pending)
      setResumeNotice(
        reconciled.dropped.length
          ? `No longer available: ${reconciled.dropped.join("; ")}. Your other selections were kept.`
          : "Your selection is ready. Review it, then reserve."
      )
      // Kept in storage until the booking succeeds or it expires: the player may
      // still have to verify their email and come back in another tab.
    })
    return () => {
      cancelled = true
    }
  }, [resume, venue.slug, day.iso, refetch])
  const courts = [...(availability.data?.courts ?? [])].sort((a, b) =>
    a.name.localeCompare(b.name, undefined, { numeric: true })
  )
  const selected = selection.filter((cell) =>
    courts.some(
      (c) =>
        c.courtId === cell.courtId &&
        c.slots.some((s) => s.start === cell.start && s.state === "available")
    )
  )
  const converted = selectionToItems(selected, venue)
  const prices = selected.map(
    (cell) =>
      courts
        .find((c) => c.courtId === cell.courtId)
        ?.slots.find((s) => s.start === cell.start)?.price
  )
  /** Raw court subtotal ("1234.50"), or undefined until every slot has a price. */
  const subtotal =
    prices.length > 0 && prices.every((p): p is string => p != null)
      ? sumPrices(prices)
      : undefined
  const total = subtotal === undefined ? undefined : formatPrice(subtotal)
  const detail = selected
    .map(
      (cell) =>
        `${courts.find((c) => c.courtId === cell.courtId)?.name ?? "Court"} · ${new Intl.DateTimeFormat("en-PH", { timeZone: venue.timezone, hour: "numeric", minute: "2-digit" }).format(new Date(cell.start))}`
    )
    .join(" · ")
  const pickDate = (iso: string) => {
    setDateIso(iso)
    setSelection([])
    setResumeNotice(null)
  }
  const pickDay = (index: number) => {
    const target = days[index]
    if (target) pickDate(target.iso)
  }
  const onToggle = (cell: SelectedCell) =>
    setSelection((cells) => toggleCell(cells, cell))
  const openCounts = days.map((d) =>
    d.iso === availability.data?.date
      ? courts.reduce(
          (n, c) => n + c.slots.filter((s) => s.state === "available").length,
          0
        )
      : undefined
  )
  return {
    days,
    dayIndex,
    day,
    availability,
    courts,
    selected,
    setSelection,
    converted,
    subtotal,
    total,
    detail,
    pickDay,
    pickDate,
    today,
    lastBookable,
    outOfWindow,
    onToggle,
    openCounts,
    resumeNotice,
    restoredPicks,
  }
}
