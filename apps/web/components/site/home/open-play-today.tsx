"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import type { KeyboardEvent } from "react"
import Link from "next/link"
import {
  ArrowRightIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  PlusIcon,
  UserIcon,
} from "lucide-react"

import type { OpenPlayListing } from "@workspace/shared"
import { Button } from "@workspace/ui/components/button"
import { Skeleton } from "@workspace/ui/components/skeleton"

import { useHomeOpenPlay } from "@/hooks/open-play/use-home-open-play"
import { startsWithinWeek } from "@/lib/open-play/home-query"

import { SAMPLE_VENUES } from "./sample-venues"
import { SampleTag } from "./sample-tag"

const MAX_DOTS = 8

type RailGame = {
  key: string
  day: string
  time: string
  venueName: string
  city: string | null
  court: string
  /** Only sample games carry a level; real listings have none. */
  level?: string
  capacity: number
  taken: number
  href: string
}

type SampleGame = {
  day: string
  time: string
  venue: (typeof SAMPLE_VENUES)[number]
  court: string
  level: string
  capacity: number
  taken: number
}

/** Sample games for the rail. Venue names and cities come from SAMPLE_VENUES. Not real listings. */
const SAMPLE_GAMES: readonly SampleGame[] = [
  {
    day: "Today",
    time: "6:30 PM",
    venue: SAMPLE_VENUES[1]!,
    court: "Court 1",
    level: "Intermediate",
    capacity: 4,
    taken: 3,
  },
  {
    day: "Today",
    time: "7:00 PM",
    venue: SAMPLE_VENUES[0]!,
    court: "Court 2",
    level: "All levels",
    capacity: 4,
    taken: 2,
  },
  {
    day: "Today",
    time: "8:00 PM",
    venue: SAMPLE_VENUES[2]!,
    court: "Court 3",
    level: "Beginners",
    capacity: 8,
    taken: 5,
  },
  {
    day: "Tomorrow",
    time: "6:00 AM",
    venue: SAMPLE_VENUES[3]!,
    court: "Court 1",
    level: "All levels",
    capacity: 4,
    taken: 1,
  },
  {
    day: "Tomorrow",
    time: "9:00 AM",
    venue: SAMPLE_VENUES[1]!,
    court: "Court 2",
    level: "Advanced",
    capacity: 4,
    taken: 4,
  },
]

function GameCard({ game }: { game: RailGame }) {
  const left = Math.max(game.capacity - game.taken, 0)
  const full = left === 0
  const dots = Math.min(game.capacity, MAX_DOTS)

  return (
    <article className="grid gap-3 rounded-[20px] border border-border bg-card p-[18px] text-card-foreground">
      <p className="text-sm font-semibold text-muted-foreground">{game.day}</p>
      <b className="text-[34px] leading-none font-extrabold tracking-[-0.03em]">
        {game.time}
      </b>
      <div>
        <p className="text-[17px] leading-snug font-semibold">
          {game.venueName}
        </p>
        <p className="text-base text-muted-foreground">
          {[game.city, game.court].filter(Boolean).join(" · ")}
        </p>
      </div>
      <div aria-hidden="true" className="flex flex-wrap gap-1">
        {Array.from({ length: dots }, (_, i) =>
          i < Math.min(game.taken, dots) ? (
            <span
              className="grid size-6 place-items-center rounded-full bg-ball text-ball-foreground ring-1 ring-ball-foreground/35 ring-inset"
              key={i}
            >
              <UserIcon className="size-3.5" />
            </span>
          ) : (
            <span
              className="grid size-6 place-items-center rounded-full border-2 border-dashed border-input text-muted-foreground"
              key={i}
            >
              <PlusIcon className="size-3" />
            </span>
          )
        )}
        {game.capacity > MAX_DOTS ? (
          <span className="ml-1 text-[13px] font-semibold text-muted-foreground">
            {game.taken}/{game.capacity}
          </span>
        ) : null}
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2.5 border-t border-border pt-3">
        {game.level ? (
          <span className="rounded-full bg-primary-soft px-2.5 py-0.5 text-[13px] font-semibold whitespace-nowrap text-primary-soft-foreground">
            {game.level}
          </span>
        ) : (
          <span className="text-[13px] text-muted-foreground">
            {game.taken} of {game.capacity} seats
          </span>
        )}
        {full ? (
          <span className="font-semibold text-muted-foreground">
            Full
            <span className="sr-only">, all {game.capacity} seats taken</span>
          </span>
        ) : (
          <span className="font-semibold text-ok">
            {left} {left === 1 ? "spot" : "spots"} left
            <span className="sr-only">
              , {game.taken} of {game.capacity} seats taken
            </span>
          </span>
        )}
      </div>
      <Button
        asChild
        className="min-h-11 rounded-full text-[15px]"
        variant={full ? "outline" : "default"}
      >
        <Link href={game.href}>{full ? "View game" : "Join"}</Link>
      </Button>
    </article>
  )
}

const SAMPLE_RAIL: readonly RailGame[] = SAMPLE_GAMES.map((g) => ({
  key: `sample-${g.day}-${g.time}-${g.venue.name}`,
  day: g.day,
  time: g.time,
  venueName: g.venue.name,
  city: g.venue.city,
  court: g.court,
  level: g.level,
  capacity: g.capacity,
  taken: g.taken,
  href: "/open-play",
}))

function formatPart(
  iso: string,
  timeZone: string,
  options: Intl.DateTimeFormatOptions
) {
  return new Intl.DateTimeFormat(undefined, { ...options, timeZone }).format(
    new Date(iso)
  )
}

function toRailGame(listing: OpenPlayListing): RailGame {
  const { startsAt, venue } = listing
  return {
    key: listing.id,
    day: formatPart(startsAt, venue.timezone, {
      weekday: "short",
      month: "short",
      day: "numeric",
    }),
    time: formatPart(startsAt, venue.timezone, {
      hour: "numeric",
      minute: "2-digit",
    }),
    venueName: venue.name,
    city: venue.city,
    court: listing.court.name,
    capacity: listing.capacity,
    taken: listing.isFull ? listing.capacity : listing.confirmedSeats,
    href: `/venues/${venue.slug}`,
  }
}

function RailSkeleton() {
  return (
    <div
      aria-busy="true"
      aria-label="Loading Open Play games"
      className="flex gap-3.5 overflow-hidden pt-1 pb-4"
      role="status"
    >
      {Array.from({ length: 3 }, (_, i) => (
        <Skeleton
          className="h-[300px] shrink-0 basis-[min(82%,320px)] rounded-[20px]"
          key={i}
        />
      ))}
    </div>
  )
}

/** Horizontal scroll-snap rail of Open Play games: real listings, or labeled samples when there are none. */
function OpenPlayToday() {
  const { data, isPending, from } = useHomeOpenPlay()
  const real = (data?.items ?? []).filter((game) =>
    startsWithinWeek(game.startsAt, from)
  )
  const sample = !isPending && real.length === 0
  const games: readonly RailGame[] = sample ? SAMPLE_RAIL : real.map(toRailGame)
  const railRef = useRef<HTMLDivElement>(null)
  const [canPrev, setCanPrev] = useState(false)
  const [canNext, setCanNext] = useState(true)

  const update = useCallback(() => {
    const rail = railRef.current
    if (!rail) return
    setCanPrev(rail.scrollLeft > 1)
    setCanNext(rail.scrollLeft + rail.clientWidth < rail.scrollWidth - 1)
  }, [])

  useEffect(() => {
    const rail = railRef.current
    if (!rail) return
    update()
    const observer = new ResizeObserver(update)
    observer.observe(rail)
    return () => observer.disconnect()
  }, [update, isPending, games.length])

  function scrollRail(direction: -1 | 1) {
    const rail = railRef.current
    if (!rail) return
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    rail.scrollBy({
      left: direction * rail.clientWidth * 0.8,
      behavior: reduce ? "auto" : "smooth",
    })
  }

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return
    event.preventDefault()
    scrollRail(event.key === "ArrowRight" ? 1 : -1)
  }

  return (
    <section
      aria-labelledby="open-play-heading"
      className="bg-muted py-12 md:py-20"
      id="games"
    >
      <div className="mx-auto max-w-[1280px] px-4 md:px-8">
        <div className="mb-7 flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
          <div>
            <h2
              className="max-w-[16ch] font-heading text-[clamp(30px,4.2vw,48px)] leading-[1.1] font-bold tracking-[-0.03em] text-balance"
              id="open-play-heading"
            >
              Games with a seat for you
            </h2>
            <p className="mt-2.5 max-w-[44ch] text-base text-muted-foreground">
              Join with one tap. Leave any time before the host closes the
              roster.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            {sample ? <SampleTag>Sample games</SampleTag> : null}
            <div className="hidden gap-2 md:flex">
              <Button
                aria-label="Previous games"
                className="size-11 rounded-[14px]"
                disabled={!canPrev}
                onClick={() => scrollRail(-1)}
                size="icon"
                type="button"
                variant="outline"
              >
                <ChevronLeftIcon aria-hidden="true" className="size-5" />
              </Button>
              <Button
                aria-label="Next games"
                className="size-11 rounded-[14px]"
                disabled={!canNext}
                onClick={() => scrollRail(1)}
                size="icon"
                type="button"
                variant="outline"
              >
                <ChevronRightIcon aria-hidden="true" className="size-5" />
              </Button>
            </div>
          </div>
        </div>
        {isPending ? (
          <RailSkeleton />
        ) : (
          <div
            aria-label="Open Play games"
            className="-mx-4 flex snap-x snap-mandatory scroll-px-4 gap-3.5 overflow-x-auto px-4 pt-1 pb-4 outline-none [scrollbar-color:var(--border)_transparent] [scrollbar-width:thin] focus-visible:ring-3 focus-visible:ring-ring/50 min-[1344px]:mx-0 min-[1344px]:scroll-px-0 min-[1344px]:px-0 md:-mx-8 md:scroll-px-8 md:px-8 [&>*]:shrink-0 [&>*]:basis-[min(82%,320px)] [&>*]:snap-start"
            onKeyDown={onKeyDown}
            onScroll={update}
            ref={railRef}
            role="region"
            tabIndex={0}
          >
            {games.map((game) => (
              <GameCard game={game} key={game.key} />
            ))}
          </div>
        )}
        <Button
          asChild
          className="mt-3 min-h-11 rounded-full px-6 text-[15px]"
          variant="outline"
        >
          <Link href="/open-play">
            Browse all games
            <ArrowRightIcon aria-hidden="true" className="size-4" />
          </Link>
        </Button>
      </div>
    </section>
  )
}

export { OpenPlayToday }
