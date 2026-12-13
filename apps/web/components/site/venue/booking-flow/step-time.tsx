"use client"

import { Button } from "@workspace/ui/components/button"

import { CourtSlotPicker } from "../court-slot-picker"
import { DateRail, shortDate } from "../date-rail"
import { SlotGridSkeleton } from "../venue-page-skeleton"
import type { BookingContext, BookingStepProps } from "./types"

/** Past date, beyond the horizon, loading, or a failed load; null once court times are ready. */
function slotStateMessage(ctx: BookingContext): React.JSX.Element | null {
  const { venue, selection } = ctx
  const { availability, day, today, lastBookable, outOfWindow } = selection
  if (outOfWindow)
    return (
      <div className="flex flex-col gap-1 py-6" role="alert">
        <p className="font-semibold text-destructive">
          {day.iso < today
            ? "That date has already passed."
            : `${venue.name} only takes bookings up to ${venue.horizonDays} days ahead (until ${shortDate(lastBookable)}).`}
        </p>
        <p className="text-sm text-muted-foreground">
          Pick a date within the booking period.
        </p>
      </div>
    )
  if (availability.isPending) return <SlotGridSkeleton />
  if (availability.isError)
    return (
      <div className="flex flex-col items-start gap-3 py-6" role="alert">
        <p>Couldn&apos;t load court times.</p>
        <Button
          className="min-h-11"
          onClick={() => void availability.refetch()}
          variant="outline"
        >
          Try again
        </Button>
      </div>
    )
  return null
}

function pickedLabel(ctx: BookingContext): string {
  const { day } = ctx.selection
  return `${day.longLabel}, ${day.iso.slice(0, 4)}`
}

/** Step 1: pick a date, a court, and one or more one-hour slots. */
function StepTime({ ctx }: BookingStepProps): React.JSX.Element {
  const { venue, selection, flow } = ctx
  const bookingReady =
    venue.bookingReady &&
    !!selection.availability.data?.bookingReady &&
    !flow.isSubmitting

  return (
    <div className="flex flex-col gap-7" data-step="time">
      <DateRail
        days={selection.days}
        lastBookableIso={selection.lastBookable}
        onPick={selection.pickDay}
        onPickDate={selection.pickDate}
        openCounts={selection.openCounts}
        pickedLabel={pickedLabel(ctx)}
        selectedIso={selection.day.iso}
        todayIso={selection.today}
        value={selection.dayIndex}
      />
      {slotStateMessage(ctx) ?? (
        <CourtSlotPicker
          details={ctx.venue.courts}
          bookingReady={bookingReady}
          courts={selection.courts}
          date={selection.day.iso}
          onToggle={selection.onToggle}
          selected={selection.selected}
          timezone={venue.timezone}
        />
      )}
    </div>
  )
}

export { StepTime }
