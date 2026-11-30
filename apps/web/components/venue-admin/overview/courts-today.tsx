"use client"

import Link from "next/link"
import { ChevronRightIcon } from "lucide-react"
import type { VenueClosure, VenueDashboardResponse } from "@workspace/shared"

import { Button } from "@workspace/ui/components/button"
import { cn } from "@workspace/ui/lib/utils"

import { BTN_SM } from "@/components/venue-admin/overview/button-styles"
import { CourtTimelineRow } from "@/components/venue-admin/overview/court-timeline-row"
import {
  SectionBody,
  SectionCard,
  SectionHeader,
} from "@/components/venue-admin/ui"
import { nowFraction, timelineColumns } from "@/lib/venue-admin/dashboard-view"
import { timelineTicks, windowText } from "@/lib/venue-admin/overview-courts"

const LEGEND = [
  { label: "Confirmed", swatch: "bg-ok" },
  { label: "To verify", swatch: "bg-info" },
  { label: "Awaiting payment", swatch: "bg-warn-bar" },
  { label: "Unavailable", swatch: "bg-bad" },
] as const

function CalendarLink({ href }: { href: string }): React.JSX.Element {
  return (
    <Button asChild className={BTN_SM} variant="outline">
      <Link href={href}>
        Open calendar
        <ChevronRightIcon aria-hidden="true" className="size-4" />
      </Link>
    </Button>
  )
}

/** Today's schedule for every court across the opening window, with live status. */
function CourtsToday({
  data,
  closures,
  now,
  calendarHref,
}: {
  data: VenueDashboardResponse
  closures: readonly VenueClosure[]
  now: Date | null
  calendarHref: string
}): React.JSX.Element {
  const timeline = timelineColumns(data.openWindow)
  const nowAt =
    timeline && now ? nowFraction(now, data.timezone, timeline) : null
  const empty =
    data.courts.length === 0
      ? "Add a court to see its schedule here."
      : !timeline
        ? "No opening hours are set for today."
        : null

  return (
    <SectionCard aria-labelledby="ct-h">
      <SectionHeader
        actions={<CalendarLink href={calendarHref} />}
        description={timeline ? `${windowText(timeline)}, live` : "Live"}
        id="ct-h"
        title="Courts today"
      />
      <SectionBody className="flex flex-col gap-3.5">
        {empty || !timeline ? (
          <p className="text-muted-foreground">{empty}</p>
        ) : (
          <>
            <div
              aria-hidden="true"
              className="flex gap-3.5 text-[12.5px] text-muted-foreground"
            >
              <div className="w-24 shrink-0" />
              <div className="flex min-w-0 flex-1 justify-between">
                {timelineTicks(timeline).map((tick, i) => (
                  <span key={i}>{tick}</span>
                ))}
              </div>
              <div className="w-[84px] shrink-0" />
            </div>
            {data.courts.map((court) => (
              <CourtTimelineRow
                closures={closures}
                court={court}
                key={court.courtId}
                now={now}
                nowAt={nowAt}
                timeline={timeline}
                timezone={data.timezone}
              />
            ))}
            <ul className="flex flex-wrap gap-x-[18px] gap-y-1 pt-1 text-[12.5px] text-muted-foreground">
              {LEGEND.map((item) => (
                <li className="flex items-center gap-1.5" key={item.label}>
                  <span
                    aria-hidden="true"
                    className={cn("size-2.5 rounded-[3px]", item.swatch)}
                  />
                  {item.label}
                </li>
              ))}
            </ul>
          </>
        )}
      </SectionBody>
    </SectionCard>
  )
}

export { CourtsToday }
