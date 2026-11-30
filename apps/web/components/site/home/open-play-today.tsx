"use client"

import Link from "next/link"
import { ArrowRightIcon } from "lucide-react"

import { Skeleton } from "@workspace/ui/components/skeleton"

import { useHomeOpenPlay } from "@/hooks/open-play/use-home-open-play"
import { startsWithinWeek } from "@/lib/open-play/home-query"

import { sampleListings } from "./sample-games"

function timeLabel(iso: string, timeZone: string) {
  return new Intl.DateTimeFormat(undefined, {
    hour: "numeric",
    minute: "2-digit",
    timeZone,
  }).format(new Date(iso))
}

function spotsLeft(n: number) {
  const left = Math.max(n, 0)
  return `${left} ${left === 1 ? "spot" : "spots"} left`
}

/** Dark strip of the next Open Play games. Real listings when there are any, otherwise labeled samples. */
function OpenPlayTodaySkeleton() {
  return (
    <section
      aria-busy="true"
      aria-label="Loading open play games"
      className="mx-auto max-w-[1280px] px-4 pt-6 md:px-8"
      role="status"
    >
      <div className="rounded-[28px] bg-ink-band px-[clamp(18px,3vw,32px)] pt-[22px] pb-6 text-hero-foreground">
        <Skeleton className="h-4 w-44 rounded-lg bg-hero-foreground/15" />
        <div className="mt-6 flex gap-6 overflow-hidden">
          {Array.from({ length: 4 }, (_, i) => (
            <div className="grid min-w-[170px] flex-1 gap-2" key={i}>
              <Skeleton className="h-7 w-20 rounded-lg bg-hero-foreground/15" />
              <Skeleton className="h-4 w-32 rounded-lg bg-hero-foreground/15" />
              <Skeleton className="h-3.5 w-24 rounded-lg bg-hero-foreground/15" />
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

function OpenPlayToday() {
  const { data, isPending, from } = useHomeOpenPlay()
  const real = (data?.items ?? []).filter((game) =>
    startsWithinWeek(game.startsAt, from)
  )
  const sample = !isPending && real.length === 0
  const items = sample ? sampleListings() : real
  if (isPending) return <OpenPlayTodaySkeleton />
  if (items.length === 0) return null

  return (
    <section className="mx-auto max-w-[1280px] px-4 pt-6 md:px-8">
      <div className="rounded-[28px] bg-ink-band px-[clamp(18px,3vw,32px)] pt-[22px] pb-2 text-hero-foreground">
        <div className="flex items-center justify-between gap-3 text-xs font-semibold tracking-[.1em]">
          <span className="inline-flex items-center gap-2.5">
            <i className="size-2.5 rounded-full bg-ball" />
            OPEN PLAY THIS WEEK
            {sample ? (
              <span className="rounded-full border border-current px-2.5 py-0.5 text-[10px] opacity-70">
                SAMPLE
              </span>
            ) : null}
          </span>
          <Link
            className="inline-flex items-center gap-1 opacity-80 transition-opacity hover:opacity-100"
            href="/open-play"
          >
            See all
            <ArrowRightIcon aria-hidden="true" className="size-4" />
          </Link>
        </div>
        <div className="mt-4 flex overflow-x-auto [scrollbar-width:none]">
          {items.map((g) => (
            <Link
              className="grid min-w-[190px] flex-1 gap-0.5 border-l border-hero-foreground/20 px-5 pt-4 pb-5 transition-colors duration-300 first:border-l-0 first:pl-0 hover:bg-hero-foreground/10"
              href={sample ? "/open-play" : `/venues/${g.venue.slug}`}
              key={g.id}
            >
              <b className="font-heading text-2xl font-bold">
                {timeLabel(g.startsAt, g.venue.timezone)}
              </b>
              <span className="truncate font-semibold">{g.venue.name}</span>
              <small className="text-[13px] opacity-65">
                {[
                  g.venue.city,
                  g.isFull ? "Full" : spotsLeft(g.capacity - g.confirmedSeats),
                ]
                  .filter(Boolean)
                  .join(" · ")}
              </small>
            </Link>
          ))}
        </div>
      </div>
    </section>
  )
}

export { OpenPlayToday }
