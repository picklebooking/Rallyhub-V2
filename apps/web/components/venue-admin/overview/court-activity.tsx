"use client"

import type { UseQueryResult } from "@tanstack/react-query"
import Link from "next/link"
import { RiArrowRightLine } from "@remixicon/react"
import type { VenueDashboardResponse } from "@workspace/shared"

import { cn } from "@workspace/ui/lib/utils"

import {
  BLOCK_CLASS,
  HATCH,
  STATUS_TEXT,
} from "@/components/venue-admin/block-style"
import {
  SectionError,
  SectionHeading,
  SectionNote,
  SectionSkeleton,
} from "@/components/venue-admin/overview/section-state"
import {
  blockStyleKey,
  formatClock,
  formatRange,
  hourLabel,
  nowFraction,
  type BlockStyleKey,
} from "@/lib/venue-admin/dashboard-view"
import {
  activityTimeline,
  hourText,
  placeInWindow,
  upcomingBlocks,
} from "@/lib/venue-admin/overview-view"

const LABEL_WIDTH = "w-24"

const LEGEND: {
  key: BlockStyleKey | "maintenance"
  label: string
  swatch: string
}[] = [
  { key: "confirmed", label: "Confirmed", swatch: "bg-primary" },
  {
    key: "submitted",
    label: "To verify",
    swatch: "border border-dashed border-primary bg-blue-soft",
  },
  { key: "unpaid", label: "Awaiting payment", swatch: "bg-ball" },
  { key: "maintenance", label: "Unavailable", swatch: HATCH },
]

const PILL: Record<BlockStyleKey, string> = {
  confirmed: "bg-primary text-primary-foreground",
  submitted:
    "border border-dashed border-primary bg-blue-soft text-blue-soft-foreground",
  unpaid: "bg-ball text-ball-foreground",
}

function CourtActivity({
  query,
  now,
  calendarHref,
  isSetup,
}: {
  query: UseQueryResult<VenueDashboardResponse>
  now: Date | null
  calendarHref: string
  isSetup: boolean
}) {
  const link = (
    <Link
      className="inline-flex items-center gap-1 rounded-md text-sm font-medium text-primary underline-offset-4 outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/50"
      href={calendarHref}
    >
      Full schedule in Calendar
      <RiArrowRightLine aria-hidden="true" className="size-4" />
    </Link>
  )
  const head = (note?: React.ReactNode) => (
    <SectionHeading
      action={link}
      id="activity-heading"
      note={note}
      title="Court activity"
    />
  )

  if (isSetup)
    return (
      <section aria-labelledby="activity-heading" className="space-y-3">
        {head()}
        <SectionNote title="Your schedule shows up here once you're live">
          Finish the setup steps above. Until then players can&apos;t book, so
          nothing is scheduled.
        </SectionNote>
      </section>
    )
  if (query.isPending)
    return (
      <section aria-labelledby="activity-heading" className="space-y-3">
        {head()}
        <SectionSkeleton className="h-60" label="Loading court activity" />
      </section>
    )
  if (query.isError || !query.data)
    return (
      <section aria-labelledby="activity-heading" className="space-y-3">
        {head()}
        <SectionError
          error={query.error}
          onRetry={() => void query.refetch()}
          title="We couldn't load court activity"
        />
      </section>
    )

  const data = query.data
  const tz = data.timezone
  const timeline = now ? activityTimeline(data.openWindow, now, tz) : null

  if (data.courts.length === 0 || (now !== null && !timeline))
    return (
      <section aria-labelledby="activity-heading" className="space-y-3">
        {head()}
        <SectionNote
          title={data.courts.length === 0 ? "No courts yet" : "Closed today"}
        >
          {data.courts.length === 0
            ? "Add a court to see its schedule here."
            : "No opening hours are set for today."}
        </SectionNote>
      </section>
    )
  if (!timeline || !now)
    return (
      <section aria-labelledby="activity-heading" className="space-y-3">
        {head()}
        <SectionSkeleton className="h-60" label="Loading court activity" />
      </section>
    )

  const span = timeline.endHour - timeline.startHour
  const upcoming = upcomingBlocks(data.courts, timeline, tz, now)
  const nowAt = nowFraction(now, tz, timeline)
  const hourKeys = Array.from(
    { length: span + 2 },
    (_, i) => timeline.startHour - 1 + i
  )
  const activeCourts = data.courts.filter(
    (court) => court.status === "ACTIVE"
  ).length

  return (
    <section aria-labelledby="activity-heading" className="space-y-3">
      {head(
        `Next ${span} hours, ${hourText(timeline.startHour)} to ${hourText(timeline.endHour)}`
      )}
      <div className="rounded-[24px] border border-border bg-card p-5 md:p-6">
        <ul className="flex flex-wrap gap-x-4 gap-y-1.5 text-xs font-medium text-muted-foreground">
          {LEGEND.map((item) => (
            <li className="flex items-center gap-1.5" key={item.key}>
              <span
                aria-hidden="true"
                className={cn("size-3 rounded-[4px]", item.swatch)}
              />
              {item.label}
            </li>
          ))}
        </ul>

        <div className="relative mt-4 hidden pb-7 md:block">
          <div className="flex">
            <span className={cn("shrink-0", LABEL_WIDTH)} />
            <div className="relative h-6 flex-1 overflow-hidden text-xs font-medium text-faint-foreground">
              {hourKeys.map((hour) => (
                <span
                  className="absolute top-0 pl-1.5 whitespace-nowrap transition-[left,opacity] duration-500 ease-out motion-reduce:transition-none"
                  key={hour}
                  style={{
                    left: `${((hour - timeline.startHour) / span) * 100}%`,
                  }}
                >
                  {hourLabel(hour)}
                </span>
              ))}
            </div>
          </div>
          <ul>
            {data.courts.map((court) => {
              const unavailable = court.status !== "ACTIVE"
              return (
                <li
                  className="flex h-14 border-t border-line-soft"
                  key={court.courtId}
                >
                  <div
                    className={cn(
                      "flex shrink-0 flex-col justify-center",
                      LABEL_WIDTH
                    )}
                  >
                    <span className="truncate text-sm font-semibold">
                      {court.name}
                    </span>
                    {unavailable ? (
                      <span className="text-xs text-muted-foreground">
                        {court.status === "MAINTENANCE"
                          ? "Maintenance"
                          : "Inactive"}
                      </span>
                    ) : null}
                  </div>
                  <div
                    className="relative flex-1 overflow-hidden"
                    style={{
                      backgroundImage:
                        "linear-gradient(to right, var(--line-soft) 1px, transparent 1px)",
                      backgroundSize: `calc(100% / ${span}) 100%`,
                    }}
                  >
                    {unavailable ? (
                      <div
                        className={cn(
                          "absolute inset-x-0.5 inset-y-1.5 flex items-center rounded-[10px] px-3 text-xs font-medium",
                          HATCH
                        )}
                      >
                        {court.status === "MAINTENANCE"
                          ? "Under maintenance"
                          : "Not in use"}
                      </div>
                    ) : (
                      court.blocks.map((block) => {
                        const key = blockStyleKey(block.status)
                        const place = placeInWindow(block, tz, timeline)
                        if (!key || !place) return null
                        const who = block.playerName ?? "Player"
                        const ended = Date.parse(block.end) <= now.getTime()
                        return (
                          <div
                            aria-label={`${who}, ${formatRange(block.start, block.end, tz)}, ${STATUS_TEXT[key]}`}
                            className="absolute inset-y-0 animate-in transition-[left,width] duration-500 ease-out zoom-in-95 fade-in motion-reduce:animate-none motion-reduce:transition-none"
                            key={`${block.reference}-${block.start}`}
                            role="img"
                            style={{
                              left: `${place.left * 100}%`,
                              width: `${place.width * 100}%`,
                            }}
                            title={`${who} · ${formatRange(block.start, block.end, tz)} · ${STATUS_TEXT[key]}`}
                          >
                            <div
                              className={cn(
                                "absolute inset-x-0.5 inset-y-1.5 overflow-hidden rounded-[10px] px-2 py-1.5 text-xs leading-tight font-medium transition-opacity duration-500",
                                BLOCK_CLASS[key],
                                ended && "opacity-55"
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
                  </div>
                </li>
              )
            })}
          </ul>
          {nowAt !== null ? (
            <div
              aria-hidden="true"
              className={cn(
                "pointer-events-none absolute top-6 right-0 bottom-7",
                "left-24"
              )}
            >
              <div
                className="absolute inset-y-0 w-0.5 bg-closed transition-[left] duration-500 ease-out motion-reduce:transition-none"
                style={{ left: `${nowAt * 100}%` }}
              >
                <span className="absolute top-full left-1/2 mt-1.5 -translate-x-1/2 rounded-md bg-closed px-1.5 py-0.5 text-[10px] font-semibold whitespace-nowrap text-background">
                  Now {formatClock(now, tz)}
                </span>
              </div>
            </div>
          ) : null}
        </div>

        {upcoming.length > 0 ? (
          <ul className="mt-4 divide-y divide-line-soft md:hidden">
            {upcoming.map((block) => {
              const key = blockStyleKey(block.status)
              if (!key) return null
              return (
                <li
                  className="grid grid-cols-[4.5rem_minmax(0,1fr)_auto] items-center gap-3 py-3"
                  key={`${block.reference}-${block.start}`}
                >
                  <span className="text-sm font-semibold tabular-nums">
                    {formatClock(block.start, tz)}
                  </span>
                  <span className="flex min-w-0 flex-col">
                    <span className="truncate text-sm font-semibold">
                      {block.courtName}
                    </span>
                    <span className="truncate text-xs text-muted-foreground">
                      {block.playerName ?? "Player"} ·{" "}
                      {formatRange(block.start, block.end, tz)}
                    </span>
                  </span>
                  <span
                    className={cn(
                      "rounded-full px-2.5 py-1 text-[11px] font-semibold",
                      PILL[key]
                    )}
                  >
                    {STATUS_TEXT[key]}
                  </span>
                </li>
              )
            })}
          </ul>
        ) : null}

        {upcoming.length === 0 ? (
          <p className="mt-4 text-sm text-muted-foreground md:mt-1">
            Nothing booked in the next {span} hours.
            {activeCourts > 0
              ? ` All ${activeCourts} ${activeCourts === 1 ? "court is" : "courts are"} open.`
              : ""}
          </p>
        ) : null}
      </div>
    </section>
  )
}

export { CourtActivity }
