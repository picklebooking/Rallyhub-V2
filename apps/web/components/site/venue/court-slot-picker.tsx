"use client"

import { useState } from "react"
import type { AvailabilitySlot, CourtAvailability } from "@workspace/shared"

import { cn } from "@workspace/ui/lib/utils"

import { formatPrice } from "@/lib/booking/money"
import {
  cellKey,
  overlapsSelection,
  type SelectedCell,
} from "@/lib/booking/selection"
import { countOpenHours } from "@/lib/booking/availability-grid"

import {
  SlotLegend,
  cellClass,
  stateWord,
  timeLabel,
} from "./availability-grid"

type CourtSlotPickerProps = {
  courts: CourtAvailability[]
  selected: SelectedCell[]
  onToggle: (cell: SelectedCell) => void
  bookingReady: boolean
  /** Picked date, "YYYY-MM-DD". Re-keys the slot grid so tiles enter again on a new date. */
  date: string
  timezone: string
}

const TILE =
  "flex min-h-[72px] w-full flex-col items-start justify-center gap-0.5 rounded-2xl px-4 py-3 text-left"
const FOCUS = "outline-none focus-visible:ring-3 focus-visible:ring-ring/50"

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

function CourtMark({ active }: { active: boolean }): React.JSX.Element {
  return (
    <svg
      aria-hidden="true"
      className={cn(
        "mb-3.5 h-[30px] w-[46px] fill-none stroke-[1.5] transition-[stroke] duration-300",
        active ? "stroke-primary" : "stroke-muted-foreground"
      )}
      viewBox="0 0 44 28"
    >
      <rect height="26" rx="2" width="42" x="1" y="1" />
      <path d="M22 1v26M14 1v26M30 1v26M1 14h13M30 14h13" />
    </svg>
  )
}

function CourtCard({
  court,
  active,
  chosen,
  index,
  onPick,
}: {
  court: CourtAvailability
  active: boolean
  chosen: number
  index: number
  onPick: () => void
}): React.JSX.Element {
  const price = lowestPrice(court)
  return (
    <button
      aria-pressed={active}
      className={cn(
        "rh-rise relative min-h-11 rounded-[20px] border p-4 text-left transition-[background-color,border-color,transform] duration-300 ease-out motion-safe:hover:-translate-y-0.5",
        FOCUS,
        active
          ? "border-primary bg-blue-soft"
          : "border-border bg-card hover:bg-muted"
      )}
      onClick={onPick}
      style={riseStyle(index, 50)}
      type="button"
    >
      <CourtMark active={active} />
      <strong className="block font-heading text-base font-semibold">
        {court.name}
      </strong>
      <span className="mt-0.5 block text-[13px] text-muted-foreground">
        {price === null
          ? `${countOpenHours(openSlots(court).map((slot) => slot.startMinute))} open`
          : `From ${formatPrice(price)} / hour`}
      </span>
      {chosen > 0 ? (
        <span
          className="rh-pop absolute top-3.5 right-3.5 rounded-full bg-ball px-2.5 py-0.5 text-[11px] font-bold text-ball-foreground"
          key={chosen}
        >
          {chosen} selected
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
  overlaps,
}: {
  slot: AvailabilitySlot
  court: CourtAvailability
  isSelected: boolean
  onToggle: (cell: SelectedCell) => void
  bookingReady: boolean
  index: number
  overlaps: boolean
}): React.JSX.Element {
  const time = timeLabel(slot.startMinute)
  const style = riseStyle(index)
  // Open Play sessions are joined from the venue page, not booked here.
  if (slot.state === "openplay")
    return (
      <div
        aria-label={`${court.name}, ${time}, Open Play, join from the venue page`}
        className={cn(TILE, "rh-rise", cellClass(slot.state, false))}
        role="note"
        style={style}
      >
        <span className="text-[15px] font-bold">{time}</span>
        <span className="text-[12.5px] font-medium">
          Open Play · join from the venue page
        </span>
      </div>
    )
  const available = slot.state === "available" && !overlaps
  const detail = isSelected
    ? "Selected · 1 hour"
    : overlaps
      ? "Overlaps selected time"
      : available
        ? slot.price === null
          ? "Available"
          : `${formatPrice(slot.price)} · 1 hour`
        : stateWord(slot.state)
  return (
    <button
      aria-label={`${court.name}, ${time}, ${isSelected ? "selected" : overlaps ? "overlaps selected time" : stateWord(slot.state)}`}
      aria-pressed={isSelected}
      className={cn(
        TILE,
        FOCUS,
        "rh-rise transition-[background-color,border-color,color,transform] duration-200 ease-out",
        cellClass(overlaps ? "held" : slot.state, isSelected),
        available && "active:scale-[0.98]",
        available && !isSelected && "hover:border-primary hover:bg-blue-soft",
        !available && "cursor-not-allowed"
      )}
      disabled={!bookingReady || !available}
      onClick={() => onToggle({ courtId: court.courtId, start: slot.start })}
      style={style}
      type="button"
    >
      <span className="text-[15px] font-bold">{time}</span>
      <span className="text-[12.5px] font-medium opacity-80">{detail}</span>
    </button>
  )
}

/**
 * Choose a court card, then pick one or more one-hour slots for it. Slots
 * chosen on other courts stay selected and are counted on each court's card,
 * so a multi-court booking is still one tap per slot.
 */
function CourtSlotPicker({
  courts,
  selected,
  onToggle,
  bookingReady,
  date,
  timezone,
}: CourtSlotPickerProps): React.JSX.Element {
  const [courtId, setCourtId] = useState<string | null>(null)
  const court = courts.find((c) => c.courtId === courtId) ?? courts[0]

  if (!court || !court.slots.length)
    return (
      <p className="py-6 text-muted-foreground">
        No court times are available for this date.
      </p>
    )

  const selectedKeys = new Set(selected.map(cellKey))

  return (
    <div className="flex flex-col gap-7">
      <div className="flex flex-col gap-3">
        <h2 className="font-heading text-[17px] font-semibold">
          Choose your court
        </h2>
        <div
          aria-label="Choose a court"
          className="grid grid-cols-2 gap-3 lg:grid-cols-3"
          role="group"
        >
          {courts.map((c, index) => (
            <CourtCard
              active={c.courtId === court.courtId}
              chosen={selected.filter((s) => s.courtId === c.courtId).length}
              court={c}
              index={index}
              key={`${date}-${c.courtId}`}
              onPick={() => setCourtId(c.courtId)}
            />
          ))}
        </div>
      </div>
      <div className="flex flex-col gap-3">
        <h2 className="font-heading text-[17px] font-semibold">
          {court.name} · pick one or more 1-hour slots
        </h2>
        <SlotLegend timezone={timezone} />
        <div
          className="grid grid-cols-2 gap-2.5 sm:grid-cols-3"
          key={`${court.courtId}-${date}`}
        >
          {court.slots.map((slot, index) => (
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
              overlaps={
                slot.state === "available" &&
                overlapsSelection(selected, {
                  courtId: court.courtId,
                  start: slot.start,
                })
              }
            />
          ))}
        </div>
      </div>
    </div>
  )
}

export { CourtSlotPicker }
export type { CourtSlotPickerProps }
