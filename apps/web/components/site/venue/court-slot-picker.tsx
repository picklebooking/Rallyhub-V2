"use client"

import { useState } from "react"
import type {
  AvailabilitySlot,
  CourtAvailability,
  PublicCourt,
} from "@workspace/shared"
import { motion } from "framer-motion"
import { Sparkles, Sun, Warehouse } from "lucide-react"

import { cn } from "@workspace/ui/lib/utils"

import {
  courtFilters,
  matchesCourtFilter,
  type CourtFilter,
} from "@/lib/booking/court-kind"
import { formatPrice } from "@/lib/booking/money"
import { cellKey, type SelectedCell } from "@/lib/booking/selection"

import {
  SlotLegend,
  cellClass,
  stateWord,
  timeLabel,
} from "./availability-grid"

type CourtSlotPickerProps = {
  courts: CourtAvailability[]
  /** The venue's courts, for each one's indoor/outdoor and premium details. */
  details: PublicCourt[]
  selected: SelectedCell[]
  onToggle: (cell: SelectedCell) => void
  bookingReady: boolean
  /** Picked date, "YYYY-MM-DD". Re-keys the slot grid so tiles enter again on a new date. */
  date: string
  timezone: string
}

const TILE =
  "flex min-h-16 w-full flex-col items-center justify-center gap-0.5 rounded-2xl px-1.5 py-2 text-center"
const FOCUS = "outline-none focus-visible:ring-3 focus-visible:ring-ring/50"

const FILTER_LABEL: Record<CourtFilter, string> = {
  all: "All courts",
  indoor: "Indoor",
  outdoor: "Outdoor",
  premium: "Premium",
}

/** Open one-hour slots a court still has on the chosen day. */
function openSlots(court: CourtAvailability): AvailabilitySlot[] {
  return court.slots.filter((slot) => slot.state === "available")
}

/** Lowest price among a court's open slots, or null when none is priced. */
function lowestPrice(court: CourtAvailability): string | null {
  const prices = openSlots(court)
    .map((slot) => slot.price)
    .filter((price): price is string => price !== null)
    .sort((a, b) => Number(a) - Number(b))
  return prices[0] ?? null
}

/** Staggered entry through the shared rh-rise keyframe (off under reduced motion). */
function riseStyle(index: number, step = 30): React.CSSProperties {
  return {
    "--rise-delay": `${Math.min(index, 16) * step}ms`,
  } as React.CSSProperties
}

/** Where a court is and whether it is premium; nothing for a plain court. */
function CourtTags({
  detail,
}: {
  detail: PublicCourt | undefined
}): React.JSX.Element | null {
  if (!detail?.placement && !detail?.isPremium) return null
  const Icon = detail.placement === "INDOOR" ? Warehouse : Sun
  return (
    <span className="mt-1.5 flex flex-wrap items-center gap-1.5 text-xs font-medium">
      {detail.placement ? (
        <span className="flex items-center gap-1 rounded-full bg-muted px-2 py-0.5 text-muted-foreground">
          <Icon aria-hidden="true" className="size-3" />
          {detail.placement === "INDOOR" ? "Indoor" : "Outdoor"}
        </span>
      ) : null}
      {detail.isPremium ? (
        <span className="flex items-center gap-1 rounded-full bg-ball px-2 py-0.5 text-ball-foreground">
          <Sparkles aria-hidden="true" className="size-3" />
          Premium
        </span>
      ) : null}
    </span>
  )
}

/** Court switcher: a swipeable row with a highlight that slides between courts. */
function CourtTab({
  court,
  detail,
  active,
  chosen,
  onPick,
}: {
  court: CourtAvailability
  detail: PublicCourt | undefined
  active: boolean
  chosen: number
  onPick: () => void
}): React.JSX.Element {
  const price = lowestPrice(court)
  return (
    <button
      aria-pressed={active}
      className={cn(
        "relative flex min-h-16 min-w-36 flex-1 shrink-0 snap-start flex-col justify-start rounded-2xl border px-4 py-2.5 text-left transition-colors duration-300",
        FOCUS,
        active ? "border-transparent" : "border-border bg-card"
      )}
      onClick={onPick}
      type="button"
    >
      {active ? (
        <motion.span
          aria-hidden="true"
          className="absolute inset-0 rounded-2xl border-2 border-primary bg-blue-soft"
          layoutId="court-tab"
          transition={{ type: "spring", stiffness: 420, damping: 34 }}
        />
      ) : null}
      <span className="relative block">
        <strong className="block font-heading text-[15px] font-semibold">
          {court.name}
        </strong>
        <span className="block text-[13px] text-muted-foreground">
          {price === null
            ? `${openSlots(court).length} open`
            : `From ${formatPrice(price)}`}
        </span>
        <CourtTags detail={detail} />
      </span>
      {chosen > 0 ? (
        <span
          className="rh-pop absolute -top-1.5 -right-1 flex min-w-5 items-center justify-center rounded-full bg-ball px-1.5 text-[11px] font-semibold text-ball-foreground"
          key={chosen}
        >
          {chosen}
          <span className="sr-only"> selected</span>
        </span>
      ) : null}
    </button>
  )
}

function SlotTile({
  slot,
  court,
  isSelected,
  onToggle,
  bookingReady,
  index,
}: {
  slot: AvailabilitySlot
  court: CourtAvailability
  isSelected: boolean
  onToggle: (cell: SelectedCell) => void
  bookingReady: boolean
  index: number
}): React.JSX.Element {
  const time = timeLabel(slot.startMinute)
  const style = riseStyle(index)
  // Open Play sessions are joined from the venue page, not booked here.
  if (slot.state === "openplay")
    return (
      <div
        aria-label={`${court.name}, ${time}, Open Play, join it further down this page`}
        className={cn(TILE, "rh-rise", cellClass(slot.state, false))}
        role="note"
        style={style}
      >
        <span className="text-[13px] font-medium">{time}</span>
        <span className="text-xs font-medium">Open Play</span>
      </div>
    )
  const available = slot.state === "available"
  const detail = isSelected
    ? "Selected"
    : available
      ? slot.price === null
        ? "Available"
        : formatPrice(slot.price)
      : stateWord(slot.state)
  return (
    <button
      aria-label={`${court.name}, ${time}, ${isSelected ? "selected" : stateWord(slot.state)}`}
      aria-pressed={isSelected}
      className={cn(
        TILE,
        FOCUS,
        "rh-rise transition-[background-color,border-color,color,transform] duration-200 ease-out",
        cellClass(slot.state, isSelected),
        available && "active:scale-[0.98]",
        available && !isSelected && "hover:border-primary hover:bg-blue-soft",
        !available && "cursor-not-allowed"
      )}
      disabled={!bookingReady || !available}
      onClick={() => onToggle({ courtId: court.courtId, start: slot.start })}
      style={style}
      type="button"
    >
      <span className="text-[13px] font-medium">{time}</span>
      <span className="text-xs font-semibold tabular-nums">{detail}</span>
    </button>
  )
}

/**
 * Pick a court, then one or more of its one-hour slots. Slots chosen on other
 * courts stay selected and are counted on each court's tab.
 */
function CourtSlotPicker({
  courts,
  details,
  selected,
  onToggle,
  bookingReady,
  date,
  timezone,
}: CourtSlotPickerProps): React.JSX.Element {
  const [courtId, setCourtId] = useState<string | null>(null)
  const [filter, setFilter] = useState<CourtFilter>("all")
  const detailById = new Map(details.map((d) => [d.id, d]))
  const listed = courts.flatMap((c) => detailById.get(c.courtId) ?? [])
  const filters = courtFilters(listed)
  const activeFilter = filters.includes(filter) ? filter : "all"
  const shown = courts.filter((c) =>
    matchesCourtFilter(detailById.get(c.courtId), activeFilter)
  )
  const court = shown.find((c) => c.courtId === courtId) ?? shown[0]

  if (!court || !court.slots.length)
    return (
      <p className="py-6 text-muted-foreground">
        No court times are available for this date.
      </p>
    )

  const selectedKeys = new Set(selected.map(cellKey))
  const upcoming = court.slots.filter((slot) => slot.state !== "past")
  const hasUpcoming = courts.some((c) =>
    c.slots.some((slot) => slot.state !== "past")
  )

  if (!hasUpcoming)
    return (
      <p className="py-6 text-muted-foreground">
        No more court times on this date. Pick another day.
      </p>
    )

  return (
    <>
      <div className="flex flex-col gap-5">
        {filters.length ? (
          <div
            aria-label="Filter courts"
            className="flex flex-wrap gap-1.5 sm:gap-2"
            role="group"
          >
            {filters.map((option) => (
              <button
                aria-pressed={option === activeFilter}
                className={cn(
                  "rounded-full border px-3 py-2 text-sm font-medium transition-colors duration-200 sm:px-4",
                  FOCUS,
                  option === activeFilter
                    ? "border-foreground bg-foreground text-background"
                    : "border-border bg-card hover:border-foreground"
                )}
                key={option}
                onClick={() => setFilter(option)}
                type="button"
              >
                {FILTER_LABEL[option]}
              </button>
            ))}
          </div>
        ) : null}
        <div
          aria-label="Choose a court"
          className="relative -mx-4 flex snap-x scroll-px-4 gap-2 overflow-x-auto px-4 py-1.5 [scrollbar-width:none] sm:mx-0 sm:scroll-px-0 sm:px-0.5"
          role="group"
        >
          {shown.map((c) => (
            <CourtTab
              active={c.courtId === court.courtId}
              chosen={selected.filter((s) => s.courtId === c.courtId).length}
              court={c}
              detail={detailById.get(c.courtId)}
              key={c.courtId}
              onPick={() => setCourtId(c.courtId)}
            />
          ))}
        </div>
        <div className="flex flex-col gap-3">
          <h3 className="font-heading text-[17px] font-semibold">
            {court.name} · pick one or more hours
          </h3>
          {upcoming.length === 0 ? (
            <p className="text-muted-foreground">
              No more times on this court. Try another court or day.
            </p>
          ) : null}
          <div
            className="grid grid-cols-3 gap-2 sm:grid-cols-4 xl:grid-cols-5"
            key={`${court.courtId}-${date}`}
          >
            {upcoming.map((slot, index) => (
              <SlotTile
                bookingReady={bookingReady}
                court={court}
                index={index}
                isSelected={
                  slot.state === "available" &&
                  selectedKeys.has(
                    cellKey({ courtId: court.courtId, start: slot.start })
                  )
                }
                key={slot.start}
                onToggle={onToggle}
                slot={slot}
              />
            ))}
          </div>
        </div>
      </div>
      <div className="mt-4">
        <SlotLegend timezone={timezone} />
      </div>
    </>
  )
}

export { CourtSlotPicker }
export type { CourtSlotPickerProps }
