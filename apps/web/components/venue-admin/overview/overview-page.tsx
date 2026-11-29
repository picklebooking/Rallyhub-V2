"use client"

import Link from "next/link"
import { useSearchParams } from "next/navigation"
import { RiArrowLeftSLine, RiArrowRightSLine } from "@remixicon/react"

import { Button } from "@workspace/ui/components/button"
import { Skeleton } from "@workspace/ui/components/skeleton"

import { CourtSchedule } from "@/components/venue-admin/overview/court-schedule"
import { KpiStrip } from "@/components/venue-admin/overview/kpi-strip"
import { PaymentsQueue } from "@/components/venue-admin/overview/payments-queue"
import { SetupChecklist } from "@/components/venue-admin/overview/setup-checklist"
import { VenueLiveNotice } from "@/components/venue-admin/overview/venue-live-notice"
import { RevenueChart } from "@/components/venue-admin/overview/revenue-chart"
import { UpNext } from "@/components/venue-admin/overview/up-next"
import { useSelectedVenue } from "@/components/venue-admin/shell/use-selected-venue"
import { useNow } from "@/hooks/venue-admin/use-now"
import { useVenueDashboard } from "@/hooks/venue-admin/use-venue-dashboard"
import { getApiErrorMessage } from "@/lib/api/api-error"
import {
  formatLongDate,
  localDate,
  shiftDate,
} from "@/lib/venue-admin/dashboard-view"
import { withVenueParam } from "@/lib/venue-admin/selected-venue"

const DATE_PARAM = /^\d{4}-\d{2}-\d{2}$/

function OverviewSkeleton() {
  return (
    <div aria-label="Loading the day" className="space-y-6" role="status">
      <span className="sr-only">Loading the day…</span>
      <Skeleton className="h-32 w-full rounded-[24px]" />
      <div className="flex flex-wrap gap-6">
        <div className="min-w-0 flex-[999_1_620px] space-y-6">
          <Skeleton className="h-64 w-full rounded-[24px]" />
          <Skeleton className="h-80 w-full rounded-[24px]" />
        </div>
        <div className="min-w-0 flex-[1_1_320px] space-y-6">
          <Skeleton className="h-72 w-full rounded-[24px]" />
          <Skeleton className="h-64 w-full rounded-[24px]" />
        </div>
      </div>
    </div>
  )
}

function OverviewPage() {
  const { venue, venues, isPending, isError } = useSelectedVenue()
  const params = useSearchParams()
  const requested = params.get("date")
  const date = requested && DATE_PARAM.test(requested) ? requested : undefined
  const dashboard = useVenueDashboard(venue?.id, date)
  const now = useNow()
  const data = dashboard.data

  const link = (day: string | undefined) => {
    const base = day ? `/venue-admin?date=${day}` : "/venue-admin"
    return withVenueParam(base, venue?.id, venues.length)
  }
  const today = data && now ? localDate(now, data.timezone) : null
  const isToday = today !== null && data?.date === today

  return (
    <div className="flex flex-col gap-6 p-4 md:p-8">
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
        {data ? (
          <nav aria-label="Change day" className="flex items-center gap-2">
            <Button
              asChild
              className="min-h-11 min-w-11 rounded-full"
              size="icon"
              variant="outline"
            >
              <Link
                aria-label="Previous day"
                href={link(shiftDate(data.date, -1))}
              >
                <RiArrowLeftSLine />
              </Link>
            </Button>
            <Button
              asChild
              className="min-h-11 rounded-full px-5"
              variant={isToday ? "default" : "outline"}
            >
              <Link aria-current={isToday ? "date" : undefined} href={link(undefined)}>
                Today
              </Link>
            </Button>
            <Button
              asChild
              className="min-h-11 min-w-11 rounded-full"
              size="icon"
              variant="outline"
            >
              <Link aria-label="Next day" href={link(shiftDate(data.date, 1))}>
                <RiArrowRightSLine />
              </Link>
            </Button>
          </nav>
        ) : null}
      </header>

      {isPending || (dashboard.isPending && !!venue) ? (
        <OverviewSkeleton />
      ) : isError || !venue ? (
        <p className="text-sm text-destructive" role="alert">
          Couldn&apos;t load your venues. Refresh the page to try again.
        </p>
      ) : dashboard.isError || !data ? (
        <div
          className="flex flex-col items-start gap-3 rounded-[24px] border border-border bg-card p-6"
          role="alert"
        >
          <p className="font-medium">
            {getApiErrorMessage(
              dashboard.error,
              "We couldn’t load this day for your venue."
            )}
          </p>
          <Button
            className="min-h-11 rounded-full px-5"
            onClick={() => void dashboard.refetch()}
            type="button"
            variant="outline"
          >
            Try again
          </Button>
        </div>
      ) : (
        <>
          <VenueLiveNotice key={venue.id} venue={venue} />
          {venue.status === "PENDING" ? (
            <SetupChecklist venue={venue} venueCount={venues.length} />
          ) : null}
          <KpiStrip date={data.date} kpis={data.kpis} />
          <div className="flex flex-wrap items-start gap-6">
            <div className="flex min-w-0 flex-[999_1_620px] flex-col gap-6">
              <PaymentsQueue
                now={now}
                paymentsHref={withVenueParam(
                  "/venue-admin/payments",
                  venue.id,
                  venues.length
                )}
                venueId={venue.id}
              />
              <CourtSchedule data={data} now={now} />
            </div>
            <div className="flex min-w-0 max-w-full flex-[1_1_320px] flex-col gap-6 lg:max-w-md">
              <RevenueChart date={data.date} revenueByDay={data.revenueByDay} />
              <UpNext
                courts={data.courts}
                now={isToday ? now : startOfDay(data)}
                timezone={data.timezone}
              />
            </div>
          </div>
        </>
      )}
    </div>
  )
}

/** On other days "up next" lists the whole day, so compare against its start. */
function startOfDay(data: { date: string }): Date {
  return new Date(`${data.date}T00:00:00Z`)
}

export { OverviewPage }
