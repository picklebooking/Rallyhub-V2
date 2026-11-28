"use client"

import Link from "next/link"
import { RiArrowLeftSLine, RiShareLine } from "@remixicon/react"

import { toast } from "sonner"

import { cn } from "@workspace/ui/lib/utils"

import { VenueCover } from "@/components/site/venue/venue-cover"
import { PillLink } from "@/components/site/shell/pill-link"
import type { PublicVenue } from "@workspace/shared"
import { formatPrice } from "@/lib/booking/money"

type Fact = { k: string; v: string }

const ICON_BTN =
  "flex items-center justify-center rounded-full outline-none focus-visible:ring-3 focus-visible:ring-ring/50"

function ShareButton({ className }: { className?: string }) {
  async function share(): Promise<void> {
    const url = window.location.href
    try {
      if (navigator.share) await navigator.share({ url })
      else {
        await navigator.clipboard.writeText(url)
        toast.success("Link copied")
      }
    } catch {
      /* user dismissed the share sheet */
    }
  }
  return (
    <button
      aria-label="Share"
      className={cn(ICON_BTN, className)}
      onClick={share}
      type="button"
    >
      <RiShareLine aria-hidden="true" className="size-[18px]" />
    </button>
  )
}

function VenueHero({ venue, facts }: { venue: PublicVenue; facts: Fact[] }) {
  return (
    <section className="mx-auto hidden w-full max-w-[1280px] flex-col gap-5 px-8 pt-7 md:flex">
      <div className="flex flex-wrap items-end justify-between gap-5">
        <div className="flex min-w-0 flex-col gap-2.5">
          <Link
            className="flex items-center text-sm font-semibold text-muted-foreground outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/50"
            href="/venues"
          >
            <RiArrowLeftSLine aria-hidden="true" className="-ml-1 size-4" />
            All venues
          </Link>
          <h1 className="font-heading text-[56px] leading-[0.95] font-extrabold tracking-[-2px]">
            {venue.name}
          </h1>
          <span className="text-[15px] text-muted-foreground">
            {[venue.address, venue.city].filter(Boolean).join(" · ")}
          </span>
        </div>
        <div className="flex flex-wrap gap-2">
          <ShareButton className="size-12 border border-input bg-card text-foreground" />
          {venue.bookingReady ? (
            <PillLink
              className="min-h-12 px-[22px]"
              href="#availability"
              tone="primary"
            >
              Check availability
            </PillLink>
          ) : null}
        </div>
      </div>

      <VenueCover
        className="h-[390px] rounded-3xl"
        src={venue.coverImage}
        name={venue.name}
        variant="venue"
      />

      {facts.length > 0 ? (
        <dl className="grid grid-cols-[repeat(auto-fit,minmax(180px,1fr))] overflow-hidden rounded-[20px] border border-border">
          {facts.map((f) => (
            <div
              className="flex flex-col gap-0.5 border-r border-border px-5 py-4 last:border-r-0"
              key={f.k}
            >
              <dt className="text-xs font-bold text-muted-foreground">{f.k}</dt>
              <dd className="font-heading text-xl font-extrabold">{f.v}</dd>
            </div>
          ))}
        </dl>
      ) : null}
    </section>
  )
}

function VenueHeroPhone({
  venue,
  fromPrice,
  tags,
}: {
  venue: PublicVenue
  fromPrice: string | null
  tags: string[]
}) {
  return (
    <div className="md:hidden">
      <div className="relative">
        <VenueCover
          className="h-[260px] w-full"
          src={venue.coverImage}
          name={venue.name}
          variant="venue"
        />
        <Link
          aria-label="Back to all courts"
          className={cn(
            ICON_BTN,
            "absolute top-3.5 left-3.5 size-11 bg-card text-foreground"
          )}
          href="/venues"
        >
          <RiArrowLeftSLine aria-hidden="true" className="size-6" />
        </Link>
        <div className="absolute top-3.5 right-3.5 flex gap-2">
          <ShareButton className="size-11 bg-card text-foreground" />
        </div>
      </div>
      <section className="relative -mt-6 flex flex-col gap-2.5 rounded-t-3xl bg-card px-4 pt-5 pb-1">
        <div className="flex items-baseline justify-between gap-3">
          <h1 className="font-heading text-[26px] leading-[1.1] font-extrabold tracking-[-0.5px]">
            {venue.name}
          </h1>
          {fromPrice !== null ? (
            <span className="font-heading text-[19px] font-extrabold whitespace-nowrap text-primary">
              {formatPrice(fromPrice)}
              <span className="text-[13px] font-semibold text-muted-foreground">
                /hr
              </span>
            </span>
          ) : null}
        </div>
        <span className="text-sm text-muted-foreground">{venue.city}</span>
        <div className="flex flex-wrap gap-1.5">
          {tags.map((t) => (
            <span
              className="rounded-full bg-secondary px-2.5 py-1.5 text-xs font-bold text-secondary-foreground"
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
