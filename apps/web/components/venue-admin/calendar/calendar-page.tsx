"use client"

import { useState } from "react"
import { usePathname, useSearchParams } from "next/navigation"
import type { VenueClosure } from "@workspace/shared"

import { Button } from "@workspace/ui/components/button"
import { Skeleton } from "@workspace/ui/components/skeleton"

import { ManualBookingDialog } from "@/components/venue-admin/bookings/manual-booking-dialog"
import { useSelectedVenue } from "@/components/venue-admin/shell/use-selected-venue"
import { PageHeader, SectionCard } from "@/components/venue-admin/ui"
import { useNow } from "@/hooks/venue-admin/use-now"
import { useVenueClosures } from "@/hooks/venue-admin/use-venue-closures"
import {
  usePrefetchVenueSchedules,
  useVenueSchedule,
} from "@/hooks/venue-admin/use-venue-schedule"
import { getApiErrorMessage } from "@/lib/api/api-error"
import { bookingPrefillDate, weekRange } from "@/lib/venue-admin/calendar-view"
import { localDate, shiftDate } from "@/lib/venue-admin/dashboard-view"
import { withVenueParam } from "@/lib/venue-admin/selected-venue"

import { CalendarActions } from "./calendar-actions"
import { CalendarGrid } from "./calendar-grid"
import { CalendarLegend } from "./calendar-legend"
import {
  buildCalendarModel,
  longDate,
  parseDate,
  parseView,
  weekText,
  type CalendarView,
} from "./calendar-model"
import { CalendarToolbar } from "./calendar-toolbar"
import { ClosureDialog } from "./closure-dialog"
import { closureTitle } from "./closure-view"
import { ClosuresPanel } from "./closures-panel"
import { DeleteClosureDialog } from "./delete-closure-dialog"

type ClosureEditor = { closure: VenueClosure | null } | null

function CalendarPage(): React.JSX.Element {
  const { venue, venues, isPending } = useSelectedVenue()
  const params = useSearchParams()
  const pathname = usePathname()
  const now = useNow()
  const [pickedCourt, setPickedCourt] = useState<string | null>(null)
  const [editor, setEditor] = useState<ClosureEditor>(null)
  const [deleting, setDeleting] = useState<VenueClosure | null>(null)
  const [adding, setAdding] = useState(false)
  const [showCancelled, setShowCancelled] = useState(false)

  const view = parseView(params.get("view"))
  // Until the venue's timezone is known, anchor on the viewer's local date.
  const fallbackToday = new Date().toISOString().slice(0, 10)
  const date =
    parseDate(params.get("date")) ??
    parseDate(params.get("week")) ??
    fallbackToday
  const range = view === "day" ? { from: date, to: date } : weekRange(date)
  const step = view === "day" ? 1 : 7

  const schedule = useVenueSchedule(
    venue?.id,
    range.from,
    range.to,
    showCancelled
  )
  const data = schedule.data
  // Neighbouring ranges load in the background so Previous/Next feel instant.
  usePrefetchVenueSchedules(
    venue?.id,
    [-1, 1].map((direction) => {
      const anchor = shiftDate(date, direction * step)
      return view === "day" ? { from: anchor, to: anchor } : weekRange(anchor)
    }),
    showCancelled
  )
  const refreshing = schedule.isFetching && schedule.isPlaceholderData
  const today = data && now ? localDate(now, data.timezone) : null

  const closuresFrom = today ?? fallbackToday
  const closures = useVenueClosures(
    venue?.id,
    closuresFrom,
    shiftDate(closuresFrom, 29)
  )

  // Update the URL in place (no server round trip, no page-level loading
  // overlay). Next.js keeps useSearchParams in sync with history.pushState, and
  // the back button still steps through dates.
  const go = (next: { view?: CalendarView; date?: string | null }): void => {
    window.history.pushState(null, "", href(next))
  }
  const href = (next: {
    view?: CalendarView
    date?: string | null
  }): string => {
    const nextView = next.view ?? view
    const query = new URLSearchParams()
    if (nextView === "week") query.set("view", "week")
    if (next.date !== null) query.set("date", next.date ?? date)
    const qs = query.toString()
    return withVenueParam(
      qs ? `${pathname}?${qs}` : pathname,
      venue?.id,
      venues.length
    )
  }

  const scheduleCourts = data?.days[0]?.courts ?? []
  const courts = scheduleCourts.map((c) => ({
    courtId: c.courtId,
    name: c.name,
  }))
  // Only active courts can be booked; the grid and week picker keep them all.
  const bookableCourts = scheduleCourts
    .filter((c) => c.status === "ACTIVE")
    .map((c) => ({ courtId: c.courtId, name: c.name }))
  const courtId =
    courts.find((c) => c.courtId === pickedCourt)?.courtId ?? courts[0]?.courtId
  const bookingCourtId = bookableCourts.some((c) => c.courtId === courtId)
    ? courtId
    : bookableCourts[0]?.courtId
  const model = data ? buildCalendarModel(data, view, courtId, now) : null
  const hasEvents = model?.columns.some((c) => c.events.length > 0) ?? false
  const courtNames = new Map(courts.map((c) => [c.courtId, c.name]))
  const rangeLabel =
    view === "day" ? longDate(date) : weekText(range.from, range.to)

  return (
    <>
      <PageHeader
        actions={
          <CalendarActions
            canAddBooking={!!data && bookableCourts.length > 0}
            onAddBooking={() => setAdding(true)}
            onBlockCourt={() => setEditor({ closure: null })}
          />
        }
        description="Every court, every booking, one day at a time."
        eyebrow="Operate"
        title="Calendar"
      />

      <div className="grid items-start gap-5 min-[901px]:grid-cols-[minmax(0,1fr)_minmax(0,320px)]">
        <SectionCard
          aria-label={view === "day" ? "Day schedule" : "Week schedule"}
          className="overflow-hidden"
        >
          <CalendarToolbar
            courtId={courtId}
            courts={courts}
            onCourtChange={setPickedCourt}
            onNext={() => go({ date: shiftDate(date, step) })}
            onPrevious={() => go({ date: shiftDate(date, -step) })}
            onToday={() => go({ date: null })}
            onShowCancelledChange={setShowCancelled}
            onViewChange={(next) => go({ view: next })}
            rangeLabel={rangeLabel}
            showCancelled={showCancelled}
            view={view}
          />
          {isPending || (schedule.isPending && !data) ? (
            <div className="space-y-3 p-5" role="status">
              <span className="sr-only">Loading the schedule…</span>
              <Skeleton className="h-14 w-full" />
              <Skeleton className="h-96 w-full" />
            </div>
          ) : schedule.isError && !data ? (
            <div className="flex flex-wrap items-center gap-3 p-5" role="alert">
              <p className="text-sm text-muted-foreground">
                {getApiErrorMessage(
                  schedule.error,
                  "Couldn’t load the schedule."
                )}
              </p>
              <Button
                className="rounded-lg"
                onClick={() => void schedule.refetch()}
                type="button"
                variant="outline"
              >
                Try again
              </Button>
            </div>
          ) : !data || courts.length === 0 ? (
            <p className="p-5 text-sm text-muted-foreground">
              This venue has no courts yet, so there is no calendar to show.
            </p>
          ) : !model ? (
            <p className="p-5 text-sm text-muted-foreground">
              {view === "day"
                ? "Closed on this day. Set your opening hours under Rates and hours."
                : "Closed all week. Set your opening hours under Rates and hours."}
            </p>
          ) : (
            <div
              aria-busy={refreshing}
              className={
                refreshing
                  ? "opacity-60 transition-opacity duration-150"
                  : "transition-opacity duration-150"
              }
            >
              <CalendarGrid
                label={
                  view === "day" ? "Courts for the day" : "Days of the week"
                }
                model={model}
              />
              {hasEvents ? null : (
                <p className="border-t border-border px-5 py-3 text-sm text-muted-foreground">
                  No bookings or closures{" "}
                  {view === "day" ? "today" : "this week"}.
                </p>
              )}
            </div>
          )}
        </SectionCard>

        <div className="flex flex-col gap-5">
          <CalendarLegend />
          <ClosuresPanel
            closures={closures.data}
            courtNames={courtNames}
            error={closures.error}
            isPending={isPending || (closures.isPending && !closures.data)}
            now={now}
            onAdd={() => setEditor({ closure: null })}
            onDelete={setDeleting}
            onEdit={(closure) => setEditor({ closure })}
            onRetry={() => void closures.refetch()}
            timezone={data?.timezone}
            today={today}
          />
        </div>
      </div>

      {venue && editor ? (
        <ClosureDialog
          closure={editor.closure}
          courts={courts}
          defaultDate={today ?? date}
          onOpenChange={(open) => {
            if (!open) setEditor(null)
          }}
          open
          timezone={data?.timezone ?? "UTC"}
          venueId={venue.id}
        />
      ) : null}
      {venue && data ? (
        <ManualBookingDialog
          courts={bookableCourts}
          defaults={{
            courtId: bookingCourtId,
            date: bookingPrefillDate(view, date, range, today),
          }}
          onOpenChange={setAdding}
          open={adding}
          timezone={data.timezone}
          venueId={venue.id}
        />
      ) : null}
      {venue ? (
        <DeleteClosureDialog
          closure={deleting}
          label={deleting ? closureTitle(deleting, courtNames) : ""}
          onClose={() => setDeleting(null)}
          venueId={venue.id}
        />
      ) : null}
    </>
  )
}

export { CalendarPage }
