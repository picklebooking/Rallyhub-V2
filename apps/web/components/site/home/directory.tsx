"use client"

import { useMemo } from "react"
import Link from "next/link"

import { usePublicVenues } from "@/hooks/public/use-public-venues"

/** "Browse by city" list. Counts come from the real venue list. */
function Directory() {
  const { data } = usePublicVenues()
  const rows = useMemo(() => {
    const counts = new Map<string, number>()
    for (const v of data?.venues ?? []) {
      if (v.city) counts.set(v.city, (counts.get(v.city) ?? 0) + 1)
    }
    return [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 6)
  }, [data])
  if (rows.length === 0 || !data) return null

  return (
    <section className="mx-auto max-w-[1280px] px-4 pt-20 md:px-8 md:pt-28">
      <div className="rounded-[32px] border border-border bg-card p-[clamp(24px,4vw,48px)]">
        <h2 className="mb-8 max-w-[22ch] font-heading text-[clamp(26px,3.6vw,42px)] leading-[1.1] font-semibold tracking-[-0.02em] text-balance">
          {data.venues.length} {data.venues.length === 1 ? "venue" : "venues"} across{" "}
          {rows.length} {rows.length === 1 ? "city" : "cities"}
        </h2>
        <div className="text-[13px] font-semibold text-muted-foreground border-b border-border pb-2.5">
          By city
        </div>
        <div className="grid gap-x-12 md:grid-cols-2">
          {rows.map(([city, count]) => (
            <Link
              className="group grid grid-cols-[1fr_auto_24px] items-center gap-3 border-b border-border py-4 transition-[padding] duration-300 ease-out outline-none hover:pl-2.5 focus-visible:ring-3 focus-visible:ring-ring/50"
              href={`/venues?q=${encodeURIComponent(city)}`}
              key={city}
            >
              <b className="font-heading text-[19px] font-semibold">{city}</b>
              <span className="text-sm text-muted-foreground">
                {count} {count === 1 ? "venue" : "venues"}
              </span>
              <i className="text-primary transition-transform duration-300 group-hover:translate-x-1 not-italic">
                →
              </i>
            </Link>
          ))}
        </div>
      </div>
    </section>
  )
}

export { Directory }
