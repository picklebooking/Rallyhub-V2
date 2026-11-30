"use client"

import Link from "next/link"
import { RiArrowLeftSLine, RiShareLine } from "@remixicon/react"

import { toast } from "sonner"

import { cn } from "@workspace/ui/lib/utils"

import { VenueCover } from "@/components/site/venue/venue-cover"
import { VenueLogo } from "@/components/site/venue/venue-logo"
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
    <section className="hidden overflow-hidden rounded-[28px] border border-border bg-card md:block">
      <VenueCover
        className="aspect-[16/10] w-full"
        name={venue.name}
        src={venue.coverImage}
        variant="venue"
      />
      <div className="grid gap-4 p-6">
        <div className="flex items-start justify-between gap-4">
          <div className="flex min-w-0 items-center gap-3">
            <VenueLogo name={venue.name} src={venue.logo} />
            <div className="grid min-w-0 gap-1.5">
              <h1 className="font-heading text-[clamp(28px,3.4vw,40px)] leading-[1.1] font-bold tracking-[-0.03em] text-balance">
                {venue.name}
              </h1>
              <span className="text-[15px] text-muted-foreground">
                {[venue.address, venue.city].filter(Boolean).join(" · ")}
              </span>
            </div>
          </div>
          <ShareButton className="size-11 shrink-0 border border-border bg-card text-foreground transition-colors hover:bg-muted" />
        </div>
        {facts.length > 0 ? (
          <dl className="flex flex-wrap gap-2">
            {facts.map((f) => (
              <div
                className="flex items-baseline gap-2 rounded-full bg-muted px-3.5 py-2 text-sm"
                key={f.k}
              >
                <dt className="text-muted-foreground">{f.k}</dt>
                <dd className="font-semibold">{f.v}</dd>
              </div>
            ))}
          </dl>
        ) : null}
      </div>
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
        <div className="flex items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-2">
            <VenueLogo name={venue.name} src={venue.logo} />
            <h1 className="font-heading text-[26px] leading-[1.1] font-extrabold tracking-[-0.5px]">
              {venue.name}
            </h1>
          </div>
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
