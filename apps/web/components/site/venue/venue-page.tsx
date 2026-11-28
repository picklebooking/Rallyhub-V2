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
import { SiteHeader } from "@/components/site/shell/site-header"
import { usePublicVenue } from "@/hooks/public/use-public-venue"
import { useVenueAvailability } from "@/hooks/public/use-venue-availability"
import { buildVenueDateRail } from "@/lib/booking/dates"
import {
  selectionToItems,
  toggleCell,
  type SelectedCell,
} from "@/lib/booking/selection"
import { formatPrice, sumPrices } from "@/lib/booking/money"
import { AvailabilityGrid } from "./availability-grid"
import { DateRail } from "./date-rail"
import { MobileBooking } from "./mobile-booking"
import { SelectionBar } from "./selection-bar"
import { VenueAbout, VenueAboutPhone, VenueLocation } from "./venue-about"
import { VenueHero, VenueHeroPhone } from "./venue-hero"
import { VenueOpenPlay } from "./venue-open-play"

type VenuePageProps = {
  slug: string
  nowMs: number
  initialVenue: PublicVenueResponse
}
function VenuePage({ slug, nowMs, initialVenue }: VenuePageProps) {
  const query = usePublicVenue(slug, initialVenue)
  if (query.isPending)
    return (
      <p role="status" className="p-8">
        Loading venue…
      </p>
    )
  if (query.isError)
    return (
      <div role="alert" className="p-8">
        <p>Couldn&apos;t load this venue.</p>
        <Button onClick={() => query.refetch()} variant="outline">
          Try again
        </Button>
      </div>
    )
  return <VenueContent key={query.data.id} nowMs={nowMs} venue={query.data} />
}
function VenueContent({
  venue,
  nowMs,
}: {
  venue: PublicVenueResponse
  nowMs: number
}) {
  const days = buildVenueDateRail(
    new Date(nowMs),
    venue.timezone,
    Math.min(14, venue.horizonDays + 1)
  )
  const [dayIndex, setDayIndex] = useState(0)
  const [selection, setSelection] = useState<SelectedCell[]>([])
  const [tab, setTab] = useState("book")
  const day = days[dayIndex] ?? days[0]!
  const availability = useVenueAvailability(venue.slug, day.iso)
  const courts = [...(availability.data?.courts ?? [])].sort((a, b) =>
    a.name.localeCompare(b.name, undefined, { numeric: true })
  )
  // A focus refetch can invalidate a selection; never keep a taken cell actionable.
  const selected = selection.filter((cell) =>
    courts.some(
      (c) =>
        c.courtId === cell.courtId &&
        c.slots.some((s) => s.start === cell.start && s.state === "available")
    )
  )
  const converted = selectionToItems(selected, venue)
  const count = selected.length
  const prices = selected.map(
    (cell) =>
      courts
        .find((c) => c.courtId === cell.courtId)
        ?.slots.find((s) => s.start === cell.start)?.price
  )
  const total =
    prices.length > 0 && prices.every((p): p is string => p != null)
      ? formatPrice(sumPrices(prices))
      : undefined
  const detail = selected
    .map(
      (cell) =>
        `${courts.find((c) => c.courtId === cell.courtId)?.name ?? "Court"} · ${new Intl.DateTimeFormat("en-PH", { timeZone: venue.timezone, hour: "numeric", minute: "2-digit" }).format(new Date(cell.start))}`
    )
    .join(" · ")
  const pickDay = (index: number) => {
    setDayIndex(index)
    setSelection([])
  }
  const onToggle = (cell: SelectedCell) =>
    setSelection((cells) => toggleCell(cells, cell))
  const openCounts = days.map((d) =>
    d.iso === availability.data?.date
      ? courts.reduce(
          (n, c) => n + c.slots.filter((s) => s.state === "available").length,
          0
        )
      : undefined
  )
  const gridProps = {
    courts,
    selected,
    onToggle,
    bookingReady: venue.bookingReady && !!availability.data?.bookingReady,
  }
  const stateMessage = availability.isPending ? (
    <p aria-live="polite" role="status" className="px-4 py-8">
      Loading court times…
    </p>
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
        <SiteHeader active="courts" variant="compact" />
      </div>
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
      <nav
        aria-label="On this page"
        className="sticky top-0 z-10 mt-7 hidden border-b border-border bg-background md:block"
      >
        <div className="mx-auto flex max-w-[1280px] gap-1 px-8">
          {[
            ["Availability", "availability"],
            ["Open Play", "open-play"],
            ["About", "about"],
            ["Location", "location"],
          ].map(([label, id]) => (
            <a
              className="min-h-12 content-center px-4 py-4 text-[15px] font-semibold text-muted-foreground outline-none hover:text-primary focus-visible:ring-3 focus-visible:ring-ring/50"
              href={`#${id}`}
              key={id}
            >
              {label}
            </a>
          ))}
        </div>
      </nav>
      <div className="hidden md:block">
        <section
          className="mx-auto flex max-w-[1280px] scroll-mt-16 flex-col gap-4 px-8 pt-8"
          id="availability"
        >
          <h2 className="font-heading text-3xl font-extrabold">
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
            <p className="text-sm text-destructive" key={error} role="alert">
              {error}
            </p>
          ))}
        </section>
        <section
          className="mx-auto max-w-[1280px] scroll-mt-16 px-8 pt-14"
          id="open-play"
        >
          <VenueOpenPlay venueId={venue.id} />
        </section>
        <section className="mx-auto flex max-w-[1280px] flex-wrap items-start gap-6 px-8 pt-14 pb-36">
          <div className="min-w-0 flex-[3_1_520px] scroll-mt-16" id="about">
            <VenueAbout venue={venue} />
          </div>
          <div className="min-w-0 flex-[2_1_360px] scroll-mt-16" id="location">
            <VenueLocation venue={venue} />
          </div>
        </section>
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
          href="#availability"
          onClear={() => setSelection([])}
          phoneVisible={tab === "book"}
          title={`${count} slot${count === 1 ? "" : "s"} selected · ${day.longLabel}`}
          total={total}
        />
      ) : null}
    </div>
  )
}
export { VenuePage }
