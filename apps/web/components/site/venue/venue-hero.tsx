"use client"

import { useState } from "react"
import Link from "next/link"
import { RiArrowLeftSLine, RiHeartLine, RiHeartFill, RiShareLine } from "@remixicon/react"

import { cn } from "@workspace/ui/lib/utils"

import { CourtArt } from "@/components/site/shell/court-art"
import { PillLink } from "@/components/site/shell/pill-link"
import type { SampleVenue } from "@/lib/venues/sample-venues"

type Fact = { k: string; v: string }

const ICON_BTN =
  "flex items-center justify-center rounded-full outline-none focus-visible:ring-3 focus-visible:ring-ring/50"

function ShareButton({ className }: { className?: string }) {
  async function share(): Promise<void> {
    const url = window.location.href
    try {
      if (navigator.share) await navigator.share({ url })
      else await navigator.clipboard.writeText(url)
    } catch {
      /* user dismissed the share sheet */
    }
  }
  return (
    <button aria-label="Share" className={cn(ICON_BTN, className)} onClick={share} type="button">
      <RiShareLine aria-hidden="true" className="size-[18px]" />
    </button>
  )
}

/** Local-only toggle until saved venues exist. */
function SaveButton({ className }: { className?: string }) {
  const [saved, setSaved] = useState(false)
  const Icon = saved ? RiHeartFill : RiHeartLine
  return (
    <button
      aria-label="Save venue"
      aria-pressed={saved}
      className={cn(ICON_BTN, className)}
      onClick={() => setSaved((v) => !v)}
      type="button"
    >
      <Icon aria-hidden="true" className="size-[18px]" />
    </button>
  )
}

function VenueHero({ venue, facts }: { venue: SampleVenue; facts: Fact[] }) {
  return (
    <section className="mx-auto hidden w-full max-w-[1280px] flex-col gap-5 px-8 pt-7 md:flex">
      <div className="flex flex-wrap items-end justify-between gap-5">
        <div className="flex min-w-0 flex-col gap-2.5">
          <Link
            className="text-muted-foreground flex items-center text-sm font-semibold outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/50"
            href="/venues"
          >
            <RiArrowLeftSLine aria-hidden="true" className="-ml-1 size-4" />
            All courts in {venue.area}
          </Link>
          <h1 className="font-heading text-[56px] leading-[0.95] font-extrabold tracking-[-2px]">{venue.name}</h1>
          <span className="text-muted-foreground text-[15px]">
            {venue.address} · {venue.rating.toFixed(1)} ({venue.reviewCount} reviews)
          </span>
        </div>
        <div className="flex flex-wrap gap-2">
          <SaveButton className="border-input bg-card text-foreground size-12 border" />
          <ShareButton className="border-input bg-card text-foreground size-12 border" />
          <PillLink className="min-h-12 px-[22px]" href="#availability" tone="primary">
            Check availability
          </PillLink>
        </div>
      </div>

      <div className="grid h-[390px] grid-cols-[2fr_1fr_1fr] grid-rows-2 gap-2.5">
        <CourtArt className="row-span-2 rounded-3xl" tone={venue.tone} variant="venue" />
        <div aria-hidden="true" className="bg-court-2 rounded-3xl" />
        <div aria-hidden="true" className="bg-muted-foreground dark:bg-disabled-foreground rounded-3xl" />
        <div aria-hidden="true" className="bg-court-4 rounded-3xl" />
        <div aria-hidden="true" className="bg-court-3 rounded-3xl" />
      </div>

      {facts.length > 0 ? (
        <dl className="border-border grid grid-cols-[repeat(auto-fit,minmax(180px,1fr))] overflow-hidden rounded-[20px] border">
          {facts.map((f) => (
            <div className="border-border flex flex-col gap-0.5 border-r px-5 py-4 last:border-r-0" key={f.k}>
              <dt className="text-muted-foreground text-xs font-bold">{f.k}</dt>
              <dd className="font-heading text-xl font-extrabold">{f.v}</dd>
            </div>
          ))}
        </dl>
      ) : null}
    </section>
  )
}

function VenueHeroPhone({ venue, fromPrice, tags }: { venue: SampleVenue; fromPrice: number | null; tags: string[] }) {
  return (
    <div className="md:hidden">
      <div className="relative">
        <CourtArt className="h-[260px] w-full" tone={venue.tone} variant="venue" />
        <Link
          aria-label="Back to all courts"
          className={cn(ICON_BTN, "bg-card text-foreground absolute top-3.5 left-3.5 size-11")}
          href="/venues"
        >
          <RiArrowLeftSLine aria-hidden="true" className="size-6" />
        </Link>
        <div className="absolute top-3.5 right-3.5 flex gap-2">
          <ShareButton className="bg-card text-foreground size-11" />
          <SaveButton className="bg-card text-foreground size-11" />
        </div>
      </div>
      <section className="bg-card relative -mt-6 flex flex-col gap-2.5 rounded-t-3xl px-4 pt-5 pb-1">
        <div className="flex items-baseline justify-between gap-3">
          <h1 className="font-heading text-[26px] leading-[1.1] font-extrabold tracking-[-0.5px]">{venue.name}</h1>
          {fromPrice !== null ? (
            <span className="font-heading text-primary text-[19px] font-extrabold whitespace-nowrap">
              ₱{fromPrice}
              <span className="text-muted-foreground text-[13px] font-semibold">/hr</span>
            </span>
          ) : null}
        </div>
        <span className="text-muted-foreground text-sm">{venue.area}</span>
        <div className="flex flex-wrap gap-1.5">
          {tags.map((t) => (
            <span
              className="bg-secondary text-secondary-foreground rounded-full px-2.5 py-1.5 text-xs font-bold"
              key={t}
            >
              {t}
            </span>
          ))}
        </div>
      </section>
    </div>
  )
}

export { VenueHero, VenueHeroPhone }
export type { Fact }
