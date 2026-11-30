"use client"

import Link from "next/link"
import { RiArrowRightLine } from "@remixicon/react"

import { Button } from "@workspace/ui/components/button"
import { Skeleton } from "@workspace/ui/components/skeleton"

import { BusinessPulse } from "@/components/venue-admin/overview/business-pulse"
import { CourtActivity } from "@/components/venue-admin/overview/court-activity"
import { NeedsAttention } from "@/components/venue-admin/overview/needs-attention"
import { SetupChecklist } from "@/components/venue-admin/overview/setup-checklist"
import { TodaysSnapshot } from "@/components/venue-admin/overview/todays-snapshot"
import { VenueLiveNotice } from "@/components/venue-admin/overview/venue-live-notice"
import { useSelectedVenue } from "@/components/venue-admin/shell/use-selected-venue"
import { useNow } from "@/hooks/venue-admin/use-now"
import { useVenueDashboard } from "@/hooks/venue-admin/use-venue-dashboard"
import { formatLongDate } from "@/lib/venue-admin/dashboard-view"
import { withVenueParam } from "@/lib/venue-admin/selected-venue"

function OverviewSkeleton() {
  return (
    <div aria-label="Loading the overview" className="space-y-8" role="status">
      <span className="sr-only">Loading the overview…</span>
      <Skeleton className="h-40 w-full rounded-[24px]" />
      <Skeleton className="h-40 w-full rounded-[24px]" />
      <Skeleton className="h-60 w-full rounded-[24px]" />
    </div>
  )
}

/**
 * Today at one venue, in the order an operator decides things: what needs
 * attention, how today is going, what is coming up, and whether the month is
 * improving. There is no day navigation; the Calendar owns other days.
 */
function OverviewPage() {
  const { venue, venues, isPending, isError } = useSelectedVenue()
  const dashboard = useVenueDashboard(venue?.id)
  const now = useNow()
  const data = dashboard.data
  const isSetup = venue?.status === "PENDING"
  const calendarHref = withVenueParam(
    "/venue-admin/calendar",
    venue?.id,
    venues.length
  )

  return (
    <div className="flex flex-col gap-8 p-4 md:p-8">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0 space-y-1.5">
          <h1 className="font-heading text-[clamp(26px,3vw,34px)] leading-[1.1] font-semibold tracking-[-0.02em] text-balance">
            {data ? formatLongDate(data.date) : "Today"}
          </h1>
          <p className="text-muted-foreground">
            {venue ? venue.name : "Your venue"}
            {data ? ` · times in ${data.timezone}` : ""}
          </p>
        </div>
        {venue ? (
          <Button
            asChild
            className="min-h-11 rounded-full px-5"
            variant="outline"
          >
            <Link href={calendarHref}>
              Open full Calendar
              <RiArrowRightLine aria-hidden="true" />
            </Link>
          </Button>
        ) : null}
      </header>

      {isPending ? (
        <OverviewSkeleton />
      ) : isError || !venue ? (
        <p className="text-sm text-destructive" role="alert">
          Couldn&apos;t load your venues. Refresh the page to try again.
        </p>
      ) : (
        // Keyed by venue so switching venues fades the whole page in fresh.
        <div
          className="flex animate-in flex-col gap-8 duration-300 fade-in slide-in-from-bottom-1 motion-reduce:animate-none"
          key={venue.id}
        >
          <VenueLiveNotice venue={venue} />
          {isSetup ? (
            <SetupChecklist venue={venue} venueCount={venues.length} />
          ) : (
            <NeedsAttention
              now={now}
              paymentsHref={withVenueParam(
                "/venue-admin/payments",
                venue.id,
                venues.length
              )}
              venueId={venue.id}
            />
          )}
          <TodaysSnapshot isSetup={isSetup} query={dashboard} />
          <CourtActivity
            calendarHref={calendarHref}
            isSetup={isSetup}
            now={now}
            query={dashboard}
          />
          <BusinessPulse isSetup={isSetup} venueId={venue.id} />
        </div>
      )}
    </div>
  )
}

export { OverviewPage }
