"use client"

import { useState } from "react"
import Link from "next/link"
import { useSearchParams } from "next/navigation"
import { RiArrowLeftSLine, RiArrowRightSLine } from "@remixicon/react"

import { Button } from "@workspace/ui/components/button"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@workspace/ui/components/select"
import { Skeleton } from "@workspace/ui/components/skeleton"
import { cn } from "@workspace/ui/lib/utils"

import {
  BLOCK_CLASS,
  HATCH,
  STATUS_TEXT,
} from "@/components/venue-admin/block-style"
import { useSelectedVenue } from "@/components/venue-admin/shell/use-selected-venue"
import { useNow } from "@/hooks/venue-admin/use-now"
import { useVenueSchedule } from "@/hooks/venue-admin/use-venue-schedule"
import { getApiErrorMessage } from "@/lib/api/api-error"
import {
  combinedWindow,
  dayHeading,
  weekLabel,
  weekRange,
} from "@/lib/venue-admin/calendar-view"
import {
  blockPlacement,
  blockStyleKey,
  formatRange,
  localDate,
  nowFraction,
  shiftDate,
  timelineColumns,
} from "@/lib/venue-admin/dashboard-view"
import { withVenueParam } from "@/lib/venue-admin/selected-venue"

const HOUR_PX = 52
const GUTTER = "w-14"
const DATE_PARAM = /^\d{4}-\d{2}-\d{2}$/

function CalendarPage() {
  const { venue, venues, isPending } = useSelectedVenue()
  const params = useSearchParams()
  const now = useNow()
  const [courtId, setCourtId] = useState<string | null>(null)

  const requested = params.get("week")
  const anchor = requested && DATE_PARAM.test(requested) ? requested : null
  // Until the venue's timezone is known, anchor on the viewer's local date.
  const fallbackToday = new Date().toISOString().slice(0, 10)
  const range = weekRange(anchor ?? fallbackToday)
  const schedule = useVenueSchedule(venue?.id, range.from, range.to)
  const data = schedule.data

  const todayInVenue = data && now ? localDate(now, data.timezone) : null
  const thisWeekIsShown = todayInVenue !== null && range.days.includes(todayInVenue)
  const link = (week: string | undefined) =>
    withVenueParam(
      week ? `/venue-admin/calendar?week=${week}` : "/venue-admin/calendar",
      venue?.id,
      venues.length
    )

  const courts = data?.days[0]?.courts ?? []
  const court = courts.find((c) => c.courtId === courtId) ?? courts[0]
  const timeline = data ? timelineColumns(combinedWindow(data.days)) : null
  const height = timeline ? timeline.labels.length * HOUR_PX : 0

  return (
    <div className="flex flex-col gap-6 p-4 md:p-8">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0 space-y-1.5">
          <h1 className="font-heading text-[clamp(26px,3vw,34px)] leading-[1.1] font-semibold tracking-[-0.02em]">
            Calendar
          </h1>
          <p className="text-muted-foreground">
            {weekLabel(range.from, range.to)}
            {data ? ` · times in ${data.timezone}` : ""}
          </p>
        </div>
        <nav aria-label="Change week" className="flex items-center gap-2">
          <Button asChild className="min-h-11 min-w-11 rounded-full" size="icon" variant="outline">
            <Link aria-label="Previous week" href={link(shiftDate(range.from, -7))}>
              <RiArrowLeftSLine />
            </Link>
          </Button>
          <Button
            asChild
            className="min-h-11 rounded-full px-5"
            variant={thisWeekIsShown ? "default" : "outline"}
          >
            <Link href={link(undefined)}>This week</Link>
          </Button>
          <Button asChild className="min-h-11 min-w-11 rounded-full" size="icon" variant="outline">
            <Link aria-label="Next week" href={link(shiftDate(range.from, 7))}>
              <RiArrowRightSLine />
            </Link>
          </Button>
        </nav>
      </header>

      <section
        aria-label="Week schedule"
        className="rounded-[24px] border border-border bg-card p-5 md:p-6"
      >
        {isPending || (schedule.isPending && !data) ? (
          <div className="space-y-3" role="status">
            <span className="sr-only">Loading the week…</span>
            <Skeleton className="h-10 w-56" />
            <Skeleton className="h-96 w-full rounded-2xl" />
          </div>
        ) : schedule.isError && !data ? (
          <div className="flex flex-wrap items-center gap-3" role="alert">
            <p className="text-sm text-muted-foreground">
              {getApiErrorMessage(schedule.error, "Couldn’t load this week.")}
            </p>
            <Button
              className="min-h-11 rounded-full"
              onClick={() => void schedule.refetch()}
              type="button"
              variant="outline"
            >
              Try again
            </Button>
          </div>
        ) : !data || !court ? (
          <p className="text-sm text-muted-foreground">
            This venue has no courts yet, so there is no calendar to show.
          </p>
        ) : !timeline ? (
          <p className="text-sm text-muted-foreground">
            Closed all week. Set your opening hours under Rates and hours.
          </p>
        ) : (
          <>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="text-sm font-medium" id="court-label">
                  Court
                </span>
                <Select onValueChange={setCourtId} value={court.courtId}>
                  <SelectTrigger
                    aria-labelledby="court-label"
                    className="min-h-11 w-48"
                  >
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="site-theme font-workspace">
                    {courts.map((c) => (
                      <SelectItem key={c.courtId} value={c.courtId}>
                        {c.name}
                        {c.status !== "ACTIVE" ? " (unavailable)" : ""}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <ul className="flex flex-wrap gap-x-4 gap-y-1.5 text-xs font-medium text-muted-foreground">
                <li className="flex items-center gap-1.5">
                  <span aria-hidden="true" className="size-3 rounded-[4px] bg-primary" />
                  Confirmed
                </li>
                <li className="flex items-center gap-1.5">
                  <span aria-hidden="true" className="size-3 rounded-[4px] border border-dashed border-primary bg-blue-soft" />
                  Payment submitted
                </li>
                <li className="flex items-center gap-1.5">
                  <span aria-hidden="true" className="size-3 rounded-[4px] bg-ball" />
                  Awaiting payment
                </li>
              </ul>
            </div>

            <div className="mt-4 overflow-x-auto pb-1">
              <div className="min-w-[760px]">
                <div className="flex">
                  <div className={cn("shrink-0", GUTTER)} />
                  <div className="grid flex-1 grid-cols-7">
                    {range.days.map((day) => {
                      const heading = dayHeading(day)
                      const isToday = day === todayInVenue
                      return (
                        <div
                          className="flex flex-col items-center gap-1 pb-3"
                          key={day}
                        >
                          <span className="text-xs font-medium text-muted-foreground">
                            {heading.weekday}
                          </span>
                          <span
                            className={cn(
                              "grid size-9 place-items-center rounded-full font-heading text-lg font-semibold tabular-nums",
                              isToday && "bg-primary text-primary-foreground"
                            )}
                          >
                            {heading.dayOfMonth}
                          </span>
                        </div>
                      )
                    })}
                  </div>
                </div>

                <div className="flex border-t border-line-soft">
                  <div className={cn("shrink-0", GUTTER)} aria-hidden="true">
                    {timeline.labels.map((label, i) => (
                      <div
                        className="pr-2 text-right text-xs font-medium text-faint-foreground"
                        key={`${label}-${i}`}
                        style={{ height: HOUR_PX }}
                      >
                        <span className="relative -top-2">{label}</span>
                      </div>
                    ))}
                  </div>
                  <div className="grid flex-1 grid-cols-7">
                    {data.days.map((day) => {
                      const dayCourt = day.courts.find(
                        (c) => c.courtId === court.courtId
                      )
                      const closed = day.openWindow === null
                      const showNow =
                        now !== null && day.date === todayInVenue
                          ? nowFraction(now, data.timezone, timeline)
                          : null
                      return (
                        <div
                          className="relative border-l border-line-soft"
                          key={day.date}
                          style={{
                            height,
                            backgroundImage:
                              "linear-gradient(to bottom, var(--line-soft) 1px, transparent 1px)",
                            backgroundSize: `100% ${HOUR_PX}px`,
                          }}
                        >
                          {closed ? (
                            <div
                              className={cn(
                                "absolute inset-x-1 inset-y-1 grid place-items-center rounded-[10px] text-xs font-medium",
                                HATCH
                              )}
                            >
                              Closed
                            </div>
                          ) : (
                            dayCourt?.blocks.map((block) => {
                              const key = blockStyleKey(block.status)
                              const place = blockPlacement(
                                block,
                                data.timezone,
                                timeline
                              )
                              if (!key || !place) return null
                              const who = block.playerName ?? "Player"
                              const range = formatRange(
                                block.start,
                                block.end,
                                data.timezone
                              )
                              return (
                                <div
                                  aria-label={`${who}, ${range}, ${STATUS_TEXT[key]}`}
                                  className="absolute inset-x-0"
                                  key={`${block.reference}-${block.start}`}
                                  role="img"
                                  style={{
                                    top: `${place.left * 100}%`,
                                    height: `${place.width * 100}%`,
                                  }}
                                  title={`${who} · ${range} · ${STATUS_TEXT[key]}`}
                                >
                                  <div
                                    className={cn(
                                      "absolute inset-x-1 inset-y-0.5 overflow-hidden rounded-[10px] px-2 py-1.5 text-xs leading-tight font-medium",
                                      BLOCK_CLASS[key]
                                    )}
                                  >
                                    <span className="block truncate">{who}</span>
                                    {key !== "confirmed" ? (
                                      <span className="block truncate opacity-80">
                                        {STATUS_TEXT[key]}
                                      </span>
                                    ) : null}
                                  </div>
                                </div>
                              )
                            })
                          )}
                          {showNow !== null ? (
                            <div
                              aria-hidden="true"
                              className="pointer-events-none absolute inset-x-0 h-0.5 bg-closed"
                              style={{ top: `${showNow * 100}%` }}
                            />
                          ) : null}
                        </div>
                      )
                    })}
                  </div>
                </div>
              </div>
            </div>
            {data.days.every(
              (day) =>
                !day.courts
                  .find((c) => c.courtId === court.courtId)
                  ?.blocks.length
            ) ? (
              <p className="mt-3 text-sm text-muted-foreground">
                No bookings for {court.name} this week.
              </p>
            ) : null}
          </>
        )}
      </section>
    </div>
  )
}

export { CalendarPage }
