"use client"

import { useMemo } from "react"
import Link from "next/link"
import { ArrowRightIcon } from "lucide-react"

import { Skeleton } from "@workspace/ui/components/skeleton"

import { usePublicVenues } from "@/hooks/public/use-public-venues"

import { Reveal } from "./reveal"
import { SampleTag } from "./sample-tag"
import { SectionDecor } from "./section-decor"
import { sampleCityCounts } from "./sample-venues"

function DirectorySkeleton() {
  return (
    <section
      aria-busy="true"
      aria-label="Loading cities"
      className="mx-auto max-w-[1280px] px-4 pt-20 md:px-8 md:pt-28"
      role="status"
    >
      <div className="rounded-[32px] border border-border bg-card p-[clamp(24px,4vw,48px)]">
        <Skeleton className="mb-8 h-10 w-3/4 max-w-md rounded-lg" />
        <div className="grid gap-x-12 md:grid-cols-2">
          {Array.from({ length: 6 }, (_, i) => (
            <div
              className="flex items-center justify-between border-b border-border py-4"
              key={i}
            >
              <Skeleton className="h-6 w-28 rounded-lg" />
              <Skeleton className="h-4 w-16 rounded-lg" />
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

/** "Browse by city" list. Counts come from the real venue list, or from labeled samples when there are no real venues. */
function Directory() {
  const { data, isPending } = usePublicVenues()
  const real = useMemo(() => {
    const counts = new Map<string, number>()
    for (const v of data?.venues ?? []) {
      if (v.city) counts.set(v.city, (counts.get(v.city) ?? 0) + 1)
    }
    return [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 6)
  }, [data])
  if (isPending) return <DirectorySkeleton />
  if (!data) return null
  const sample = data.venues.length === 0
  const rows = sample ? sampleCityCounts() : real
  if (rows.length === 0) return null

  return (
    <section
      aria-labelledby="directory-heading"
      className="relative isolate overflow-clip"
    >
      <SectionDecor zone="cities" />
      <div className="relative mx-auto max-w-[1280px] px-4 pt-14 md:px-8 md:pt-24">
        <div className="rounded-[32px] border border-border bg-card p-[clamp(24px,4vw,48px)]">
          <Reveal className="mb-6 flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
            <h2
              className="font-heading text-[clamp(26px,3.6vw,42px)] leading-[1.1] font-bold tracking-[-0.03em] text-balance"
              id="directory-heading"
            >
              Browse by city
            </h2>
            {sample ? <SampleTag>Sample cities</SampleTag> : null}
          </Reveal>
          <div className="grid gap-x-12 md:grid-cols-2">
            {rows.map(([city, count]) => (
              <Reveal key={city}>
                <Link
                  className="group grid min-h-14 grid-cols-[1fr_auto_24px] items-center gap-3 border-b border-border py-4 transition-[padding] duration-300 ease-out outline-none hover:pl-2.5 focus-visible:ring-3 focus-visible:ring-ring/50 motion-reduce:transition-none"
                  href={
                    sample ? "#venues" : `/venues?q=${encodeURIComponent(city)}`
                  }
                >
                  <b className="font-heading text-[19px] font-semibold">
                    {city}
                  </b>
                  <span className="text-base text-muted-foreground">
                    {count} {count === 1 ? "venue" : "venues"}
                    {sample ? " (sample)" : ""}
                  </span>
                  <ArrowRightIcon
                    aria-hidden="true"
                    className="size-4 text-primary transition-transform duration-300 group-hover:translate-x-1 motion-reduce:transition-none"
                  />
                </Link>
              </Reveal>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}

export { Directory }
