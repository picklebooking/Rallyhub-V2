"use client"

import Link from "next/link"
import { ArrowRightIcon } from "lucide-react"

import type { OpenPlayListing } from "@workspace/shared"
import { Button } from "@workspace/ui/components/button"
import { cn } from "@workspace/ui/lib/utils"

import {
  OpenPlayCard,
  OpenPlayTicket,
  TICKET_ACTION_CLASS,
} from "@/components/open-play/open-play-card"
import { OpenPlayCardSkeleton } from "@/components/open-play/open-play-card-skeleton"
import { useHomeOpenPlay } from "@/hooks/open-play/use-home-open-play"
import { startsWithinWeek } from "@/lib/open-play/home-query"
import { listingState, orderGames } from "@/lib/open-play/list-order"
import { getDayLabel, getTicketState } from "@/lib/open-play/ticket-state"

import { SAMPLE_VENUES } from "./sample-venues"
import { SampleTag } from "./sample-tag"
import { SectionDecor } from "./section-decor"
import { Reveal } from "./reveal"
import { RAIL_CLASS, RailButtons, useSnapRail } from "./snap-rail"

type SampleGame = {
  day: string
  time: string
  venue: (typeof SAMPLE_VENUES)[number]
  court: string
  capacity: number
  taken: number
}

/** Sample games for the rail, open seats first. Venue names and cities come from SAMPLE_VENUES. Not real listings. */
const SAMPLE_GAMES: readonly SampleGame[] = [
  {
    day: "Today",
    time: "6:30 PM",
    venue: SAMPLE_VENUES[1]!,
    court: "Court 1",
    capacity: 4,
    taken: 3,
  },
  {
    day: "Today",
    time: "7:00 PM",
    venue: SAMPLE_VENUES[0]!,
    court: "Court 2",
    capacity: 4,
    taken: 2,
  },
  {
    day: "Today",
    time: "8:00 PM",
    venue: SAMPLE_VENUES[2]!,
    court: "Court 3",
    capacity: 8,
    taken: 5,
  },
  {
    day: "Tomorrow",
    time: "6:00 AM",
    venue: SAMPLE_VENUES[3]!,
    court: "Court 1",
    capacity: 4,
    taken: 1,
  },
  {
    day: "Tomorrow",
    time: "9:00 AM",
    venue: SAMPLE_VENUES[1]!,
    court: "Court 2",
    capacity: 4,
    taken: 4,
  },
]

/** Rail action: a link, since the rail never joins in place. */
function RailAction({
  full,
  href,
  fullLabel = "View venue",
}: {
  full: boolean
  href: string
  fullLabel?: string
}) {
  return (
    <Button
      asChild
      className={TICKET_ACTION_CLASS}
      variant={full ? "outline" : "default"}
    >
      <Link href={href}>{full ? fullLabel : "Join"}</Link>
    </Button>
  )
}

function SampleTicket({ game }: { game: SampleGame }) {
  const state = getTicketState(game.capacity, game.taken)
  const full = state === "full"
  return (
    <OpenPlayTicket
      action={
        <RailAction
          full={full}
          // Sample venues have no page, so a full sample points at the directory.
          fullLabel="Browse venues"
          href={full ? "/venues" : "/open-play"}
        />
      }
      capacity={game.capacity}
      day={game.day}
      ground="muted"
      meta={`${game.court} · ${game.venue.city}`}
      state={state}
      taken={game.taken}
      time={game.time}
      venue={game.venue.name}
    />
  )
}

function RealTicket({ listing, now }: { listing: OpenPlayListing; now: Date }) {
  return (
    <OpenPlayCard
      action={
        <RailAction
          full={listingState(listing) === "full"}
          href={`/venues/${listing.venue.slug}`}
        />
      }
      day={getDayLabel(listing.startsAt, listing.venue.timezone, now)}
      ground="muted"
      listing={listing}
    />
  )
}

function RailSkeleton() {
  return (
    <div
      aria-busy="true"
      aria-label="Loading Open Play games"
      className="-mt-2 flex gap-3.5 overflow-hidden pt-3 pb-6"
      role="status"
    >
      {Array.from({ length: 3 }, (_, i) => (
        <OpenPlayCardSkeleton
          className="shrink-0 basis-[min(82%,320px)]"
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
  const { open, full } = orderGames(real)
  const now = new Date(from)
  const { railRef, canPrev, canNext, update, scrollRail, onKeyDown } =
    useSnapRail([isPending, sample ? SAMPLE_GAMES.length : real.length])

  return (
    <section
      aria-labelledby="open-play-heading"
      className="relative isolate overflow-clip bg-muted py-12 md:py-20"
      id="games"
    >
      <SectionDecor zone="games" />
      <div className="relative mx-auto max-w-[1280px] px-4 md:px-8">
        <Reveal className="mb-7 flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
          <div>
            <h2
              className="max-w-[16ch] font-heading text-[clamp(30px,4.2vw,48px)] leading-[1.1] font-semibold tracking-[-0.03em] text-balance"
              id="open-play-heading"
            >
              Games with a seat for you
            </h2>
            <p className="mt-2.5 max-w-[44ch] text-base text-muted-foreground">
              Jump into a game that needs one more player. Changed your mind?
              You can leave before the host locks the lineup.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            {sample ? <SampleTag>Sample games</SampleTag> : null}
            <RailButtons
              canNext={canNext}
              canPrev={canPrev}
              label="games"
              onScroll={scrollRail}
            />
          </div>
        </Reveal>
        <Reveal variant="fade">
          {isPending ? (
            <RailSkeleton />
          ) : (
            <div
              aria-label="Open Play games"
              // Extra room so the hover lift, focus ring and shadow are not clipped.
              className={cn(RAIL_CLASS, "-mt-2 pt-3 pb-6")}
              onKeyDown={onKeyDown}
              onScroll={update}
              ref={railRef}
              role="region"
              tabIndex={0}
            >
              {sample
                ? SAMPLE_GAMES.map((game) => (
                    <SampleTicket
                      game={game}
                      key={`${game.day}-${game.time}-${game.venue.name}`}
                    />
                  ))
                : [...open, ...full].map((listing) => (
                    <RealTicket key={listing.id} listing={listing} now={now} />
                  ))}
            </div>
          )}
          <Button
            asChild
            className="mt-1 min-h-11 rounded-full px-6 text-[15px]"
            variant="outline"
          >
            <Link href="/open-play">
              Browse all games
              <ArrowRightIcon aria-hidden="true" className="size-4" />
            </Link>
          </Button>
        </Reveal>
      </div>
    </section>
  )
}

export { OpenPlayToday }
