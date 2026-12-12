"use client"

import Link from "next/link"
import { ArrowRightIcon, ClockIcon, MapPinIcon } from "lucide-react"
import type { PublicVenueListItem } from "@workspace/shared"
import { Button } from "@workspace/ui/components/button"
import { Skeleton } from "@workspace/ui/components/skeleton"

import { usePublicVenues } from "@/hooks/public/use-public-venues"
import { formatPrice } from "@/lib/booking/money"

import { Reveal } from "./reveal"

const MAX_ROWS = 5
const MAX_TIMES = 4

function formatStart(start: string, timeZone: string): string {
  return new Intl.DateTimeFormat("en-PH", {
    timeZone,
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(start))
}

function Stat({ value, label }: { value: number; label: string }) {
  return (
    <div className="rounded-3xl border border-border bg-card p-5">
      <p className="font-heading text-[clamp(32px,4vw,44px)] leading-none font-bold tabular-nums">
        {value}
      </p>
      <p className="mt-2 text-sm text-muted-foreground">{label}</p>
    </div>
  )
}

function BoardRow({ venue }: { venue: PublicVenueListItem }) {
  const { openSlotCount, openStartCount, starts } = venue.todayAvailability
  const times = starts
    .slice(0, MAX_TIMES)
    .map((start) => formatStart(start, venue.timezone))
  const extra = Math.max(0, openStartCount - times.length)
  const place = venue.city ?? venue.address

  return (
    <>
      <Link
        className="group grid gap-4 rounded-3xl border border-border bg-card p-4 transition-[border-color,transform] duration-300 outline-none hover:border-primary focus-visible:ring-3 focus-visible:ring-ring/50 motion-safe:hover:-translate-y-0.5 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center sm:p-5 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1.4fr)_auto]"
        href={`/venues/${venue.slug}`}
      >
        <div className="min-w-0">
          <p className="truncate font-heading text-lg font-semibold md:text-xl">
            {venue.name}
          </p>
          <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground">
            {place ? (
              <span className="inline-flex min-w-0 items-center gap-1.5">
                <MapPinIcon aria-hidden="true" className="size-3.5 shrink-0" />
                <span className="truncate">{place}</span>
              </span>
            ) : null}
            {venue.hourlyRate ? (
              <span>From {formatPrice(venue.hourlyRate)} / hour</span>
            ) : null}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 sm:col-span-2 lg:col-span-1">
          <span className="inline-flex items-center gap-1.5 text-sm font-semibold">
            <ClockIcon aria-hidden="true" className="size-4 text-primary" />
            {openSlotCount} open today
          </span>
          {times.map((time) => (
            <span
              className="rounded-full bg-blue-soft px-3 py-1 text-sm font-semibold text-blue-soft-foreground tabular-nums"
              key={time}
            >
              {time}
            </span>
          ))}
          {extra > 0 ? (
            <span className="text-sm text-muted-foreground">+{extra} more</span>
          ) : null}
        </div>
        <span className="inline-flex min-h-11 items-center gap-2 justify-self-start rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground sm:col-start-2 sm:row-start-1 sm:justify-self-end lg:col-start-auto lg:row-start-auto">
          Book
          <ArrowRightIcon
            aria-hidden="true"
            className="size-4 transition-transform duration-300 group-hover:translate-x-1 motion-reduce:transition-none"
          />
        </span>
      </Link>
    </>
  )
}

/**
 * Live board of today's open courts, built from the real venue list. It
 * renders nothing when there are no venues, so it never shows placeholder data.
 */
function TodayBoard() {
  const query = usePublicVenues()
  if (query.isError) return null

  if (query.isPending) {
    return (
      <section
        aria-label="Loading today's open courts"
        className="mx-auto max-w-[1280px] px-4 pt-14 md:px-8 md:pt-24"
      >
        <Skeleton className="h-10 w-72 max-w-full" />
        <div className="mt-6 grid gap-3">
          {[0, 1, 2].map((row) => (
            <Skeleton className="h-24 w-full rounded-3xl" key={row} />
          ))}
        </div>
      </section>
    )
  }

  const venues = query.data.venues
  if (venues.length === 0) return null

  const bookable = venues.filter((venue) => venue.bookingReady)
  const openToday = bookable
    .filter((venue) => venue.todayAvailability.openSlotCount > 0)
    .sort(
      (a, b) =>
        b.todayAvailability.openSlotCount - a.todayAvailability.openSlotCount
    )
  const totalOpen = openToday.reduce(
    (sum, venue) => sum + venue.todayAvailability.openSlotCount,
    0
  )
  const totalCourts = bookable.reduce((sum, venue) => sum + venue.courtCount, 0)
  const shown = openToday.slice(0, MAX_ROWS)

  return (
    <section
      aria-labelledby="today-heading"
      className="relative mx-auto max-w-[1280px] px-4 pt-14 md:px-8 md:pt-24"
      id="today"
    >
      <Reveal className="mb-7 flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
        <div>
          <h2
            className="max-w-[18ch] font-heading text-[clamp(30px,4.2vw,48px)] leading-[1.1] font-bold tracking-[-0.03em] text-balance"
            id="today-heading"
          >
            Courts open today
          </h2>
          <p className="mt-2.5 max-w-[48ch] text-base text-muted-foreground">
            {openToday.length > 0
              ? "Hours still free at venues on RallyHub. Pick one and book in a few taps."
              : "Nothing is free today, but tomorrow's hours are open to book."}
          </p>
        </div>
        <Button
          asChild
          className="min-h-11 rounded-full px-5"
          variant="outline"
        >
          <Link href="/venues">
            See all courts
            <ArrowRightIcon aria-hidden="true" data-icon="inline-end" />
          </Link>
        </Button>
      </Reveal>

      <Reveal className="mb-4 grid grid-cols-3 gap-3">
        <Stat
          label={
            bookable.length === 1
              ? "venue taking bookings"
              : "venues taking bookings"
          }
          value={bookable.length}
        />
        <Stat
          label={totalCourts === 1 ? "court" : "courts"}
          value={totalCourts}
        />
        <Stat label="open hours today" value={totalOpen} />
      </Reveal>

      {shown.length > 0 ? (
        <ul className="grid gap-3">
          {shown.map((venue, index) => (
            <Reveal
              as="li"
              key={venue.id}
              variant={index % 2 === 0 ? "left" : "right"}
            >
              <BoardRow venue={venue} />
            </Reveal>
          ))}
        </ul>
      ) : null}
    </section>
  )
}

export { TodayBoard }
