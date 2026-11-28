"use client"
import { useState } from "react"
import type { CourtAvailability } from "@workspace/shared"
import { Button } from "@workspace/ui/components/button"
import type { SelectedCell } from "@/lib/booking/selection"
import { SlotButton, timeLabel } from "./availability-grid"
function MobileBooking({
  courts,
  selected,
  onToggle,
  bookingReady,
}: {
  courts: CourtAvailability[]
  selected: SelectedCell[]
  onToggle: (cell: SelectedCell) => void
  bookingReady: boolean
}) {
  const [courtId, setCourtId] = useState<string | null>(null)
  const court = courts.find((c) => c.courtId === courtId) ?? courts[0]
  return (
    <div className="flex flex-col gap-4 px-4">
      <div
        aria-label="Choose a court"
        className="flex gap-2 overflow-x-auto"
        role="group"
      >
        {courts.map((c) => (
          <Button
            aria-pressed={court?.courtId === c.courtId}
            className="min-h-11 shrink-0 rounded-full"
            key={c.courtId}
            onClick={() => setCourtId(c.courtId)}
            variant={court?.courtId === c.courtId ? "default" : "outline"}
          >
            {c.name}
          </Button>
        ))}
      </div>
      {!court || !court.slots.length ? (
        <p className="py-6 text-muted-foreground">
          No court times are available for this date.
        </p>
      ) : (
        <div className="flex flex-col gap-2">
          {court.slots.map((slot) => (
            <div
              className="grid grid-cols-[1fr_1fr] items-center gap-3"
              key={slot.start}
            >
              <span className="text-sm font-semibold">
                {timeLabel(slot.startMinute)}
              </span>
              <SlotButton
                bookingReady={bookingReady}
                courtId={court.courtId}
                courtName={court.name}
                onToggle={onToggle}
                selected={selected}
                slot={slot}
              />
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
export { MobileBooking }
