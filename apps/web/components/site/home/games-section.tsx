"use client"

import { useMemo } from "react"
import Link from "next/link"
import { RiArrowRightLine } from "@remixicon/react"

import { OpenPlayCard } from "@/components/open-play/open-play-card"
import { useOpenPlayListings } from "@/hooks/open-play/use-open-play-listings"

import { OpenPlayGridSkeleton } from "@/components/open-play/open-play-card-skeleton"
import { sampleListings } from "./sample-games"
import { SampleTag } from "./sample-tag"

function GamesSection() {
  const query = useMemo(
    () => ({ from: new Date().toISOString(), pageSize: 3 }),
    []
  )
  const { data, isPending } = useOpenPlayListings(query)
  const real = data?.items ?? []
  const sample = !isPending && real.length === 0
  const items = sample ? sampleListings() : real.slice(0, 3)

  return (
    <section className="mx-auto max-w-[1280px] px-4 pt-20 md:px-8 md:pt-28">
      <div className="mb-9 flex flex-wrap items-end justify-between gap-6">
        <h2 className="max-w-[16ch] font-heading text-[clamp(30px,4.2vw,48px)] leading-[1.1] font-bold tracking-[-0.03em] text-balance">
          Games with a seat for you
        </h2>
        <div className="grid gap-3">
          {sample ? <SampleTag>Sample games</SampleTag> : null}
          <p className="max-w-[44ch] text-muted-foreground">
            Join with one tap. Leave any time before the host closes the roster.
          </p>
        </div>
      </div>
      {isPending ? (
        <OpenPlayGridSkeleton count={3} />
      ) : (
        <div className="grid [grid-template-columns:repeat(auto-fill,minmax(300px,1fr))] gap-5">
          {items.map((listing) => (
            <OpenPlayCard
              action={
                <Link
                  className="inline-flex min-h-11 items-center rounded-full bg-primary px-6 text-[15px] font-semibold text-primary-foreground transition-colors outline-none hover:bg-primary/90 focus-visible:ring-3 focus-visible:ring-ring/50"
                  href="/open-play"
                >
                  {listing.isFull ? "View" : "Join"}
                </Link>
              }
              key={listing.id}
              listing={listing}
            />
          ))}
        </div>
      )}
      <div className="mt-9 flex justify-center">
        <Link
          className="group inline-flex min-h-11 items-center gap-2 rounded-full border border-border px-6 text-[15px] font-semibold transition-colors outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50"
          href="/open-play"
        >
          Browse all games
          <RiArrowRightLine className="size-4 transition-transform duration-300 group-hover:translate-x-1" />
        </Link>
      </div>
    </section>
  )
}

export { GamesSection }
