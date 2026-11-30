"use client"
import { useState } from "react"
import type { PublicVenueResponse } from "@workspace/shared"
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@workspace/ui/components/tabs"
import { Button } from "@workspace/ui/components/button"
import { Skeleton } from "@workspace/ui/components/skeleton"
import Link from "next/link"
import { SiteHeader } from "@/components/site/shell/site-header"
import { usePublicVenue } from "@/hooks/public/use-public-venue"
import { useVenueSelection } from "@/hooks/booking/use-venue-selection"
import { useReserveFlow } from "@/hooks/booking/use-reserve-flow"
import { OpenPlayChoice } from "./open-play-choice"
import { formatPrice } from "@/lib/booking/money"
import { AvailabilityGrid } from "./availability-grid"
import { DateRail } from "./date-rail"
import { MobileBooking } from "./mobile-booking"
import { BookingSummary } from "./booking-summary"
import { SelectionBar } from "./selection-bar"
import { VenueAbout, VenueAboutPhone, VenueLocation } from "./venue-about"
import { VenueHero, VenueHeroPhone } from "./venue-hero"
import { VenueOpenPlay } from "./venue-open-play"

type VenuePageProps = {
  slug: string
  nowMs: number
  initialVenue: PublicVenueResponse
  initialDate?: string
  resume?: boolean
}
function VenuePage({
  slug,
  nowMs,
  initialVenue,
  initialDate,
  resume,
}: VenuePageProps) {
  const query = usePublicVenue(slug, initialVenue)
  if (query.isPending) return <VenuePageSkeleton />
  if (query.isError)
    return (
      <div role="alert" className="p-8">
        <p>Couldn&apos;t load this venue.</p>
        <Button onClick={() => query.refetch()} variant="outline">
          Try again
        </Button>
      </div>
    )
  return (
    <VenueContent
      key={query.data.id}
      nowMs={nowMs}
      venue={query.data}
      initialDate={initialDate}
      resume={resume}
    />
  )
}
function SlotGridSkeleton() {
  return (
    <div
      aria-busy="true"
      aria-label="Loading court times"
      className="space-y-5 px-4 py-6"
      role="status"
    >
      <div className="flex gap-2 overflow-hidden">
        {Array.from({ length: 6 }, (_, i) => (
          <Skeleton className="h-14 w-16 shrink-0 rounded-2xl" key={i} />
        ))}
      </div>
      <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 md:grid-cols-6">
        {Array.from({ length: 18 }, (_, i) => (
          <Skeleton className="h-11 rounded-xl" key={i} />
        ))}
      </div>
    </div>
  )
}

function VenuePageSkeleton() {
  return (
    <div
      aria-busy="true"
      aria-label="Loading venue"
      className="mx-auto max-w-[1280px] space-y-6 px-4 py-6 md:px-8"
      role="status"
    >
      <Skeleton className="h-[260px] w-full rounded-3xl md:h-[340px]" />
      <div className="space-y-3">
        <Skeleton className="h-9 w-2/3 max-w-md rounded-lg" />
        <Skeleton className="h-4 w-1/3 max-w-xs rounded-lg" />
      </div>
      <SlotGridSkeleton />
    </div>
  )
}

function VenueContent({
  venue,
  nowMs,
  initialDate,
  resume,
}: {
  venue: PublicVenueResponse
  nowMs: number
  initialDate?: string
  resume?: boolean
}) {
  const selection = useVenueSelection(venue, nowMs, initialDate, resume)
  const flow = useReserveFlow(venue, selection)
  const {
    days,
    dayIndex,
    day,
    availability,
    courts,
    selected,
    converted,
    total,
    detail,
    pickDay,
    onToggle,
    openCounts,
  } = selection
  const count = selected.length
  const [tab, setTab] = useState("book")
  const gridProps = {
    courts,
    selected,
    onToggle,
    bookingReady:
      venue.bookingReady &&
      !!availability.data?.bookingReady &&
      !flow.isSubmitting,
  }
  const stateMessage = availability.isPending ? (
    <SlotGridSkeleton />
  ) : availability.isError ? (
    <div role="alert" className="flex flex-col items-start gap-3 px-4 py-8">
      <p>Couldn&apos;t load court times.</p>
      <Button onClick={() => availability.refetch()} variant="outline">
        Try again
      </Button>
    </div>
  ) : null
  return (
    <div className="min-h-svh bg-surface-soft font-sans text-foreground md:bg-background">
      <div className="hidden md:block">
        <SiteHeader
          announcement={{
            text: "Open Play join links make it easy to invite players →",
            shortText: "Invite players to Open Play →",
            href: "/open-play",
          }}
        />
      </div>
      <VenueHeroPhone
        fromPrice={venue.hourlyRate}
        tags={[`${venue.courtCount} courts`]}
        venue={venue}
      />
      {!venue.bookingReady ? (
        <p
          role="status"
          className="mx-auto mt-6 max-w-[1216px] rounded-2xl border border-border bg-secondary p-4 font-semibold text-secondary-foreground"
        >
          Online booking isn&apos;t available yet
        </p>
      ) : null}
      {selection.resumeNotice ? (
        <p
          className="mx-auto mt-4 max-w-[1216px] rounded-2xl border border-border bg-secondary p-4 text-secondary-foreground"
          role="status"
        >
          {selection.resumeNotice}
        </p>
      ) : null}
      {flow.error ? (
        <p
          className="mx-auto mt-4 max-w-[1216px] rounded-2xl border border-destructive p-4 text-destructive"
          role="alert"
        >
          {flow.error}
        </p>
      ) : null}
      <div className="mx-auto hidden max-w-[1280px] px-8 pb-24 md:block">
        <nav
          aria-label="Breadcrumb"
          className="flex items-center gap-2.5 pt-7 pb-2 text-sm text-muted-foreground"
        >
          <Link
            className="outline-none hover:text-foreground focus-visible:underline"
            href="/venues"
          >
            Courts
          </Link>
          <span aria-hidden="true">/</span>
          <b className="font-semibold text-foreground">{venue.name}</b>
        </nav>
        <div className="mt-4 grid items-start gap-8 lg:grid-cols-[minmax(0,1.55fr)_minmax(320px,1fr)]">
          <div className="min-w-0">
            <VenueHero
              facts={[
                { k: "Courts", v: String(venue.courtCount) },
                { k: "Time zone", v: venue.timezone },
                ...(venue.hourlyRate === null
                  ? []
                  : [{ k: "Hourly rate", v: formatPrice(venue.hourlyRate) }]),
              ]}
              venue={venue}
            />
            <nav
              aria-label="On this page"
              className="sticky top-0 z-10 mt-6 flex gap-1 border-b border-border bg-background"
            >
              {[
                ["Availability", "availability"],
                ["Open Play", "open-play"],
                ["About", "about"],
                ["Location", "location"],
              ].map(([label, id]) => (
                <a
                  className="min-h-12 content-center px-4 py-4 text-[15px] font-semibold text-muted-foreground transition-colors outline-none hover:text-primary focus-visible:ring-3 focus-visible:ring-ring/50"
                  href={`#${id}`}
                  key={id}
                >
                  {label}
                </a>
              ))}
            </nav>
            <section
              className="flex scroll-mt-16 flex-col gap-4 pt-8"
              id="availability"
            >
              <h2 className="font-heading text-3xl font-bold tracking-[-0.02em]">
                Pick your court time
              </h2>
              <p className="text-sm text-muted-foreground">
                Available · Held · Booked · Open Play · Closed. All times in{" "}
                {venue.timezone}.
              </p>
              <DateRail
                days={days}
                onPick={pickDay}
                openCounts={openCounts}
                value={dayIndex}
              />
              {stateMessage ?? (
                <AvailabilityGrid {...gridProps} dayLabel={day.longLabel} />
              )}
              {converted.errors.map((error) => (
                <p
                  className="text-sm text-destructive"
                  key={error}
                  role="alert"
                >
                  {error}
                </p>
              ))}
            </section>
            <section className="scroll-mt-16 pt-14" id="open-play">
              <VenueOpenPlay venueId={venue.id} />
            </section>
            <section className="grid gap-6 pt-14">
              <div className="min-w-0 scroll-mt-16" id="about">
                <VenueAbout venue={venue} />
              </div>
              <div className="min-w-0 scroll-mt-16" id="location">
                <VenueLocation venue={venue} />
              </div>
            </section>
          </div>
          {venue.bookingReady ? (
            <aside aria-label="Booking summary" className="lg:sticky lg:top-6">
              <BookingSummary
                count={count}
                detail={detail}
                disabled={!flow.enabled}
                fromPrice={venue.hourlyRate}
                isSubmitting={flow.isSubmitting}
                onClear={() => selection.setSelection([])}
                onReserve={() => void flow.reserve()}
                option={
                  flow.allowOpenPlay ? (
                    <OpenPlayChoice
                      checked={flow.openPlay}
                      disabled={flow.isSubmitting}
                      onChange={flow.setOpenPlay}
                    />
                  ) : null
                }
                title={`${count} slot${count === 1 ? "" : "s"} selected · ${day.longLabel}`}
                total={total}
              />
            </aside>
          ) : null}
        </div>
      </div>
      <Tabs className="gap-0 md:hidden" onValueChange={setTab} value={tab}>
        <TabsList
          className="sticky top-0 z-10 grid h-auto w-full grid-cols-3 rounded-none border-b border-border bg-card px-2 py-0"
          variant="line"
        >
          {[
            ["Book", "book"],
            ["Open Play", "open-play"],
            ["About", "about"],
          ].map(([label, id]) => (
            <TabsTrigger
              className="min-h-[52px] text-[15px] font-semibold data-active:text-primary"
              key={id}
              value={id!}
            >
              {label}
            </TabsTrigger>
          ))}
        </TabsList>
        <TabsContent className="flex flex-col gap-4 pt-4 pb-36" value="book">
          <DateRail
            days={days}
            onPick={pickDay}
            openCounts={openCounts}
            value={dayIndex}
            variant="phone"
          />
          {stateMessage ?? <MobileBooking {...gridProps} />}
          {converted.errors.map((error) => (
            <p
              className="px-4 text-sm text-destructive"
              key={error}
              role="alert"
            >
              {error}
            </p>
          ))}
          <p className="px-4 text-xs text-muted-foreground">
            All times in {venue.timezone}.
          </p>
        </TabsContent>
        <TabsContent className="px-4 py-6" value="open-play">
          <VenueOpenPlay venueId={venue.id} />
        </TabsContent>
        <TabsContent value="about">
          <VenueAboutPhone venue={venue} />
        </TabsContent>
      </Tabs>
      {venue.bookingReady ? (
        <SelectionBar
          count={count}
          detail={detail}
          onReserve={() => void flow.reserve()}
          disabled={!flow.enabled}
          isSubmitting={flow.isSubmitting}
          option={
            flow.allowOpenPlay ? (
              <OpenPlayChoice
                checked={flow.openPlay}
                disabled={flow.isSubmitting}
                onChange={flow.setOpenPlay}
              />
            ) : null
          }
          phoneVisible={tab === "book"}
          title={`${count} slot${count === 1 ? "" : "s"} selected · ${day.longLabel}`}
          total={total}
        />
      ) : null}
    </div>
  )
}
export { VenuePage }
