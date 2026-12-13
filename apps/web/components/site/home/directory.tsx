"use client"

import { useMemo } from "react"
import Link from "next/link"
import { ArrowRightIcon } from "lucide-react"

import { Skeleton } from "@workspace/ui/components/skeleton"
import { cn } from "@workspace/ui/lib/utils"

import { Ball } from "@/components/site/cards/seat-balls"
import { VenueCover } from "@/components/site/venue/venue-cover"
import { usePublicVenues } from "@/hooks/public/use-public-venues"

import { Reveal } from "./reveal"
import { SampleTag } from "./sample-tag"
import { SectionDecor } from "./section-decor"
import { sampleCityCounts } from "./sample-venues"

const SECTION_CLASS =
  "relative mx-auto max-w-[1280px] px-4 pt-14 md:px-8 md:pt-24"
const BENTO_CLASS = "grid grid-cols-2 gap-2.5 md:grid-cols-3 md:gap-3.5"

/** Card system for one-link tiles: 24px radius, border to --input and a 4px lift on hover, 3px focus ring. */
const TILE_CLASS =
  "group relative flex h-full flex-col justify-end overflow-hidden rounded-3xl border shadow-(--card-shadow) transition-[transform,box-shadow,border-color] duration-300 ease-[cubic-bezier(.22,1,.36,1)] hover:shadow-(--card-shadow-hover) focus-visible:shadow-(--card-shadow-hover) focus-visible:outline-3 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-ring motion-safe:hover:-translate-y-1 [@media(hover:hover)]:motion-safe:focus-visible:-translate-y-1 [@media(hover:hover)]:motion-safe:active:-translate-y-px motion-reduce:transition-none"

/**
 * Grid placement for tile `i` of `n`. Phone: 2 columns, the first tile full
 * width, a lone last small tile full width. md+: 3 columns, the first tile
 * 2x2, the next two stacked beside it, then rows of three with a short last
 * row stretched to fill.
 */
function tileSpan(i: number, n: number): string {
  const last = i === n - 1
  if (i === 0) {
    return n === 1 ? "col-span-2 md:col-span-3" : "col-span-2 md:row-span-2"
  }
  const phone = (n - 1) % 2 === 1 && last ? "col-span-2" : "col-span-1"
  if (n === 2) return `${phone} md:col-span-1 md:row-span-2`
  const rest = n - 3
  if (i >= 3 && last && rest % 3 === 1) return `${phone} md:col-span-3`
  if (i >= 3 && last && rest % 3 === 2) return `${phone} md:col-span-2`
  return `${phone} md:col-span-1`
}

function Rings({ className }: { className: string }) {
  return (
    <svg
      aria-hidden="true"
      className={cn("pointer-events-none absolute aspect-square", className)}
      focusable="false"
      viewBox="-100 -100 200 200"
    >
      <g fill="none" stroke="currentColor" strokeWidth="9">
        <circle r="95" />
        <circle r="71" />
        <circle r="47" />
      </g>
      <circle fill="currentColor" r="23" />
    </svg>
  )
}

type CityTileProps = {
  city: string
  count: number
  href: string
  sample: boolean
  /** Big tile only: a real venue photo from this city. */
  cover?: { src: string; name: string } | null
}

function countLabel(count: number, sample: boolean): string {
  return `${count} ${count === 1 ? "venue" : "venues"}${sample ? " (sample)" : ""}`
}

/** The city with the most venues: hero-blue tile (or a real venue photo under a scrim). */
function BigCityTile({ city, count, href, sample, cover }: CityTileProps) {
  return (
    <Link
      className={cn(
        TILE_CLASS,
        "min-h-[200px] border-transparent bg-hero py-5 pr-20 pl-5 text-hero-foreground md:min-h-[278px] md:p-[26px] md:pr-24"
      )}
      href={href}
    >
      {cover ? (
        <div aria-hidden="true" className="absolute inset-0">
          <VenueCover className="size-full" name={cover.name} src={cover.src} />
          <div className="absolute inset-0 bg-ink-band/25" />
          <div className="absolute inset-0 bg-linear-to-t from-ink-band/90 via-ink-band/55 to-ink-band/0" />
        </div>
      ) : (
        <>
          <Rings className="-top-[70px] -right-[56px] w-[190px] text-hero-deep md:-top-[30%] md:-right-[14%] md:w-[min(420px,80%)]" />
          <span
            aria-hidden="true"
            className="absolute top-3.5 right-[40%] size-6 text-ball [--hole:var(--ball-deep)] md:top-[16%] md:right-[30%] md:size-[30px]"
          >
            <Ball />
          </span>
        </>
      )}
      <span className="relative font-heading text-[32px] leading-[1.1] font-semibold tracking-[-0.03em] text-balance md:text-[clamp(30px,3.4vw,44px)]">
        {city}
      </span>
      <span className="sr-only">, </span>
      <span className="relative text-[17px] text-hero-muted">
        {countLabel(count, sample)}
      </span>
      <span
        aria-hidden="true"
        className="absolute right-5 bottom-5 grid size-[52px] place-items-center rounded-full bg-ball text-ball-foreground transition-transform duration-300 motion-safe:group-hover:translate-x-[3px] md:right-[22px] md:bottom-[22px]"
      >
        <ArrowRightIcon className="size-5" />
      </span>
    </Link>
  )
}

function SmallCityTile({ city, count, href, sample }: CityTileProps) {
  return (
    <Link
      className={cn(
        TILE_CLASS,
        "min-h-[116px] gap-0.5 border-border bg-card p-3.5 text-card-foreground hover:border-input focus-visible:border-input md:min-h-[132px] md:py-[18px] md:pr-[68px] md:pl-5"
      )}
      href={href}
    >
      <Rings className="-top-[26px] -right-[26px] w-[76px] text-bg-line md:-top-[34px] md:-right-[34px] md:w-[120px]" />
      <span className="relative font-heading text-lg leading-[1.15] font-semibold tracking-[-0.01em] break-words md:text-[21px]">
        {city}
      </span>
      <span className="sr-only">, </span>
      <span className="relative text-[15px] text-muted-foreground">
        {countLabel(count, sample)}
      </span>
      <span
        aria-hidden="true"
        className="absolute right-4 bottom-4 hidden size-11 place-items-center rounded-full bg-secondary text-secondary-foreground transition-transform duration-300 motion-safe:group-hover:translate-x-[3px] md:grid"
      >
        <ArrowRightIcon className="size-[18px]" />
      </span>
    </Link>
  )
}

function DirectorySkeleton() {
  return (
    <section
      aria-busy="true"
      aria-label="Loading cities"
      className={SECTION_CLASS}
      role="status"
    >
      <Skeleton className="mb-6 h-10 w-3/4 max-w-xs rounded-lg" />
      <div className={BENTO_CLASS}>
        {Array.from({ length: 3 }, (_, i) => (
          <Skeleton
            className={cn(
              "rounded-3xl",
              tileSpan(i, 3),
              i === 0
                ? "min-h-[200px] md:min-h-[278px]"
                : "min-h-[116px] md:min-h-[132px]"
            )}
            key={i}
          />
        ))}
      </div>
    </section>
  )
}

/** "Browse by city" bento. Counts come from the real venue list, or from labeled samples when there are no real venues. */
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
  const topCity = rows[0]?.[0]
  const coverVenue = sample
    ? undefined
    : data.venues.find((v) => v.city === topCity && v.coverImage)
  const cover =
    coverVenue?.coverImage != null
      ? { src: coverVenue.coverImage, name: coverVenue.name }
      : null

  return (
    <section
      aria-labelledby="directory-heading"
      className="relative isolate overflow-clip"
    >
      <SectionDecor zone="cities" />
      <div className={SECTION_CLASS}>
        <Reveal className="mb-6 flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
          <h2
            className="font-heading text-[clamp(26px,3.6vw,42px)] leading-[1.1] font-semibold tracking-[-0.03em] text-balance"
            id="directory-heading"
          >
            Browse by city
          </h2>
          {sample ? <SampleTag>Sample cities</SampleTag> : null}
        </Reveal>
        <div className={BENTO_CLASS}>
          {rows.map(([city, count], i) => {
            const props: CityTileProps = {
              city,
              count,
              sample,
              href: sample
                ? "#venues"
                : `/venues?q=${encodeURIComponent(city)}`,
            }
            return (
              <Reveal
                className={cn("grid", tileSpan(i, rows.length))}
                key={city}
                variant={i % 2 === 0 ? "left" : "right"}
              >
                {i === 0 ? (
                  <BigCityTile {...props} cover={cover} />
                ) : (
                  <SmallCityTile {...props} />
                )}
              </Reveal>
            )
          })}
        </div>
      </div>
    </section>
  )
}

export { Directory }
