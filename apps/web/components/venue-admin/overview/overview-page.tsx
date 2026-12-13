"use client"

import { useState } from "react"

import { ManualBookingDialog } from "@/components/venue-admin/bookings/manual-booking-dialog"
import { SectionBody, SectionCard } from "@/components/venue-admin/ui"
import { BookingFunnelCard } from "@/components/venue-admin/overview/booking-funnel-card"
import { CourtsToday } from "@/components/venue-admin/overview/courts-today"
import { KpiRow } from "@/components/venue-admin/overview/kpi-row"
import { NeedsAttention } from "@/components/venue-admin/overview/needs-attention"
import { OverviewHeader } from "@/components/venue-admin/overview/overview-header"
import { OverviewLoading } from "@/components/venue-admin/overview/overview-loading"
import { PaymentsBanner } from "@/components/venue-admin/overview/payments-banner"
import { PeakHoursCard } from "@/components/venue-admin/overview/peak-hours-card"
import { RevenueSection } from "@/components/venue-admin/overview/revenue-section"
import { SectionError } from "@/components/venue-admin/overview/section-state"
import { SetupChecklist } from "@/components/venue-admin/overview/setup-checklist"
import { TopPlayersCard } from "@/components/venue-admin/overview/top-players-card"
import { UpcomingOpenPlay } from "@/components/venue-admin/overview/upcoming-open-play"
import { VenueVisitorsCard } from "@/components/venue-admin/overview/venue-visitors-card"
import { VenueLiveNotice } from "@/components/venue-admin/overview/venue-live-notice"
import { SPLIT, THREE } from "@/components/venue-admin/overview/layout"
import { useSelectedVenue } from "@/components/venue-admin/shell/use-selected-venue"
import { useCourts } from "@/hooks/venue-admin/use-courts"
import { useNow } from "@/hooks/venue-admin/use-now"
import { useVenueDashboard } from "@/hooks/venue-admin/use-venue-dashboard"
import { useVenueSchedule } from "@/hooks/venue-admin/use-venue-schedule"
import { formatLongDate } from "@/lib/venue-admin/dashboard-view"
import {
  activeClosures,
  unpaidBlocks,
} from "@/lib/venue-admin/overview-attention"
import { withVenueParam } from "@/lib/venue-admin/selected-venue"

/**
 * Today at one venue: what needs you, how the day is going, what is coming up
 * and how the month compares. There is no day navigation; the Calendar owns
 * other days.
 */
function OverviewPage(): React.JSX.Element {
  const { venue, venues, isPending, isError } = useSelectedVenue()
  const dashboard = useVenueDashboard(venue?.id)
  const now = useNow()
  const data = dashboard.data
  const courts = useCourts(venue?.id)
  const activeCourts = (courts.data ?? [])
    .filter((court) => court.status === "ACTIVE")
    .map((court) => ({ courtId: court.id, name: court.name }))
  const [adding, setAdding] = useState(false)
  const isSetup = venue?.status === "PENDING"
  const schedule = useVenueSchedule(
    data && !isSetup ? venue?.id : undefined,
    data?.date ?? "",
    data?.date ?? ""
  )
  const closures = activeClosures(schedule.data?.days[0]?.closures ?? [], now)
  const href = (path: string): string =>
    withVenueParam(path, venue?.id, venues.length)

  return (
    <>
      <OverviewHeader
        eyebrow={
          data
            ? `${formatLongDate(data.date)} ${data.date.slice(0, 4)}`
            : "Today"
        }
        onAddBooking={
          venue && data && activeCourts.length > 0
            ? () => setAdding(true)
            : undefined
        }
        venueName={venue?.name}
      />

      {isPending ? (
        <OverviewLoading />
      ) : isError || !venue ? (
        <p className="text-destructive" role="alert">
          Couldn&apos;t load your venues. Refresh the page to try again.
        </p>
      ) : (
        // Keyed by venue so switching venues fades the whole page in fresh.
        <div
          className="flex animate-in flex-col gap-5 duration-300 fade-in motion-reduce:animate-none"
          key={venue.id}
        >
          <VenueLiveNotice venue={venue} />
          {isSetup ? (
            <>
              <SetupChecklist venue={venue} venueCount={venues.length} />
              <SectionCard>
                <SectionBody>
                  <p className="font-semibold">
                    Today&apos;s numbers appear once your venue is live
                  </p>
                  <p className="text-[13px] text-muted-foreground">
                    Bookings, court utilization and revenue show up here after
                    the first booking.
                  </p>
                </SectionBody>
              </SectionCard>
            </>
          ) : dashboard.isPending ? (
            <OverviewLoading />
          ) : dashboard.isError || !data ? (
            <SectionError
              error={dashboard.error}
              onRetry={() => void dashboard.refetch()}
              title="We couldn't load today's overview"
            />
          ) : (
            <>
              <PaymentsBanner
                count={data.kpis.paymentsToVerify.count}
                href={href("/venue-admin/payments")}
                oldestMinutes={data.kpis.paymentsToVerify.oldestWaitingMinutes}
              />
              <KpiRow
                closures={closures.length}
                data={data}
                unpaidBookings={unpaidBlocks(data.courts, now).length}
              />
              <RevenueSection venueId={venue.id} />
              <div className={SPLIT}>
                <CourtsToday
                  calendarHref={href("/venue-admin/calendar")}
                  closures={closures}
                  data={data}
                  now={now}
                />
                <NeedsAttention
                  closures={closures}
                  data={data}
                  hrefs={{
                    payments: href("/venue-admin/payments"),
                    bookings: href("/venue-admin/bookings"),
                    calendar: href("/venue-admin/calendar"),
                  }}
                  now={now}
                  venueId={venue.id}
                />
              </div>
              <div className={SPLIT}>
                <PeakHoursCard />
                <TopPlayersCard />
              </div>
              <div className={THREE}>
                <VenueVisitorsCard />
                <BookingFunnelCard />
                <UpcomingOpenPlay
                  href={href("/venue-admin/open-play")}
                  now={now}
                  today={data.date}
                  venueId={venue.id}
                />
              </div>
            </>
          )}
        </div>
      )}

      {venue && data ? (
        <ManualBookingDialog
          key={`add-booking-${venue.id}`}
          courts={activeCourts}
          defaults={{ date: data.date }}
          onOpenChange={setAdding}
          open={adding}
          timezone={data.timezone}
          venueId={venue.id}
        />
      ) : null}
    </>
  )
}

export { OverviewPage }
