"use client"

import { useState } from "react"
import type { AvailabilitySlot, CourtAvailability } from "@workspace/shared"

import { cn } from "@workspace/ui/lib/utils"

import { formatPrice } from "@/lib/booking/money"
import { cellKey, type SelectedCell } from "@/lib/booking/selection"

import { cellClass, stateWord, timeLabel } from "./availability-grid"

type CourtSlotPickerProps = {
  courts: CourtAvailability[]
  selected: SelectedCell[]
  onToggle: (cell: SelectedCell) => void
  bookingReady: boolean
}

const TILE =
  "flex min-h-[72px] w-full flex-col items-start justify-center gap-0.5 rounded-2xl px-4 py-3 text-left outline-none focus-visible:ring-3 focus-visible:ring-ring/50"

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

function CourtMark({ active }: { active: boolean }): React.JSX.Element {
  return (
    <svg
      aria-hidden="true"
      className={cn(
        "mb-3.5 h-[30px] w-[46px] fill-none stroke-[1.4]",
        active ? "stroke-primary" : "stroke-muted-foreground"
      )}
      viewBox="0 0 44 28"
    >
      <rect height="26" rx="2" width="42" x="1" y="1" />
      <path d="M22 1v26M14 1v26M30 1v26M1 14h13M30 14h13" />
    </svg>
  )
}

function SlotTile({
  slot,
  court,
  selected,
  onToggle,
  bookingReady,
}: {
  slot: AvailabilitySlot
  court: CourtAvailability
  selected: SelectedCell[]
  onToggle: (cell: SelectedCell) => void
  bookingReady: boolean
}): React.JSX.Element {
  const cell = { courtId: court.courtId, start: slot.start }
  const isSelected =
    selected.some((c) => cellKey(c) === cellKey(cell)) &&
    slot.state === "available"
  const detail = isSelected
    ? "Selected · 1 hour"
    : slot.state === "available"
      ? slot.price === null
        ? "Available"
        : `${formatPrice(slot.price)} · 1 hour`
      : stateWord(slot.state)
  const label = `${court.name}, ${timeLabel(slot.startMinute)}, ${isSelected ? "selected" : stateWord(slot.state)}`
  const className = cn(
    TILE,
    cellClass(slot.state, isSelected),
    slot.state === "available" &&
      !isSelected &&
      "transition-colors hover:border-primary hover:bg-primary-soft",
    slot.state !== "available" && !isSelected && "cursor-not-allowed"
  )
  const body = (
    <>
      <span className="text-[15px] font-bold">
        {timeLabel(slot.startMinute)}
      </span>
      <span
        className={cn(
          "text-[12.5px] font-medium",
          isSelected ? "text-primary-foreground/85" : "opacity-80"
        )}
      >
        {detail}
      </span>
    </>
  )
  if (slot.state === "openplay")
    return (
      <a
        aria-label={label}
        className={cn(className, "cursor-pointer")}
        href="#open-play"
      >
        <span className="text-[15px] font-bold">
          {timeLabel(slot.startMinute)}
        </span>
        <span className="text-[12.5px] font-medium">
          Open Play · see sessions
        </span>
      </a>
    )
  return (
    <button
      aria-label={label}
      aria-pressed={isSelected}
      className={className}
      disabled={!bookingReady || slot.state !== "available"}
      onClick={() => onToggle(cell)}
      type="button"
    >
      {body}
    </button>
  )
}

/**
 * Desktop booking: choose a court card, then pick one or more one-hour slots
 * for it. Slots chosen on other courts stay selected and are counted on each
 * court's card, so a multi-court booking is still one tap per slot.
 */
function CourtSlotPicker({
  courts,
  selected,
  onToggle,
  bookingReady,
}: CourtSlotPickerProps): React.JSX.Element {
  const [courtId, setCourtId] = useState<string | null>(null)
  const court = courts.find((c) => c.courtId === courtId) ?? courts[0]

  if (!court || !court.slots.length)
    return (
      <p className="py-6 text-muted-foreground">
        No court times are available for this date.
      </p>
    )

  return (
    <div className="flex flex-col gap-7">
      <div className="flex flex-col gap-3">
        <h3 className="font-heading text-[17px] font-bold tracking-[-0.01em]">
          Choose your court
        </h3>
        <div
          aria-label="Choose a court"
          className="grid grid-cols-2 gap-3 lg:grid-cols-3"
          role="group"
        >
          {courts.map((c) => {
            const active = c.courtId === court.courtId
            const price = lowestPrice(c)
            const chosen = selected.filter(
              (s) => s.courtId === c.courtId
            ).length
            return (
              <button
                aria-pressed={active}
                className={cn(
                  "relative rounded-[20px] border p-4 text-left transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
                  active
                    ? "border-primary bg-primary-soft"
                    : "border-border bg-card hover:bg-muted"
                )}
                key={c.courtId}
                onClick={() => setCourtId(c.courtId)}
                type="button"
              >
                <CourtMark active={active} />
                <strong className="block font-heading text-base font-bold">
                  {c.name}
                </strong>
                <span className="mt-0.5 block text-[13px] text-muted-foreground">
                  {price === null
                    ? `${openSlots(c).length} open`
                    : `From ${formatPrice(price)} / hour`}
                </span>
                {chosen > 0 ? (
                  <span className="absolute top-3.5 right-3.5 rounded-full bg-primary px-2.5 py-0.5 text-[11px] font-bold text-primary-foreground">
                    {chosen} selected
                  </span>
                ) : null}
              </button>
            )
          })}
        </div>
      </div>
      <div className="flex flex-col gap-3">
        <h3 className="font-heading text-[17px] font-bold tracking-[-0.01em]">
          {court.name} · pick one or more 1-hour slots
        </h3>
        <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-3">
          {court.slots.map((slot) => (
            <SlotTile
              bookingReady={bookingReady}
              court={court}
              key={slot.start}
              onToggle={onToggle}
              selected={selected}
              slot={slot}
            />
          ))}
        </div>
      </div>
    </div>
  )
}

export { CourtSlotPicker }
export type { CourtSlotPickerProps }
