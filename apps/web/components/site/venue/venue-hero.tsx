"use client"

import { Share2Icon } from "lucide-react"
import { toast } from "sonner"

import type { PublicVenue } from "@workspace/shared"
import { Button } from "@workspace/ui/components/button"

import { VenueCover } from "@/components/site/venue/venue-cover"
import { VenueLogo } from "@/components/site/venue/venue-logo"

type Fact = { k: string; v: string }

function ShareButton() {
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
    <Button
      aria-label="Share this venue"
      className="size-11 shrink-0 rounded-full sm:w-auto sm:px-5"
      onClick={share}
      variant="outline"
    >
      <Share2Icon aria-hidden="true" className="size-[18px]" />
      <span className="hidden sm:inline">Share</span>
    </Button>
  )
}

/**
 * Title row, the single cover image and the venue's fact pills. The data
 * contract carries one cover, so it gets one tall, deliberate frame rather
 * than a gallery grid; on wider screens the facts sit on the photo's scrim.
 */
function VenueHero({
  venue,
  facts,
  onBook,
}: {
  venue: PublicVenue
  facts: Fact[]
  /** Omit when the venue can't take bookings. */
  onBook?: () => void
}) {
  const place = [venue.address, venue.city].filter(Boolean).join(" · ")
  return (
    <section aria-labelledby="venue-title" className="flex flex-col gap-5">
      <div className="flex items-center justify-between gap-4">
        <div className="flex min-w-0 items-center gap-3 md:gap-4">
          <VenueLogo
            className="size-14 rounded-2xl border border-border bg-card md:size-[68px] md:rounded-[20px]"
            name={venue.name}
            src={venue.logo}
          />
          <div className="grid min-w-0 gap-1 md:gap-1.5">
            <h1
              className="font-heading text-[clamp(28px,3.6vw,44px)] leading-[1.1] font-bold tracking-[-0.03em] text-balance"
              id="venue-title"
            >
              {venue.name}
            </h1>
            {place ? (
              <span className="text-sm text-muted-foreground md:text-[15px]">
                {place}
              </span>
            ) : null}
          </div>
        </div>
        <div className="flex shrink-0 gap-2">
          <ShareButton />
          {onBook ? (
            <Button
              className="hidden h-11 rounded-full px-6 font-semibold lg:inline-flex"
              onClick={onBook}
              type="button"
            >
              Book a court
            </Button>
          ) : null}
        </div>
      </div>
      <div className="relative">
        <div className="relative overflow-hidden rounded-[22px] border border-border md:rounded-[28px]">
          <VenueCover
            className="h-[220px] w-full sm:h-[340px] lg:h-[420px]"
            name={venue.name}
            src={venue.coverImage}
            variant="venue"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 hidden h-1/2 bg-linear-to-t from-brand-ink/55 to-transparent md:block"
          />
        </div>
        {facts.length > 0 ? (
          <dl className="mt-4 flex flex-wrap gap-2 md:absolute md:bottom-5 md:left-5 md:mt-0 md:max-w-[calc(100%-40px)]">
            {facts.map((f) => (
              <div
                className="flex items-baseline gap-2 rounded-full bg-muted px-3.5 py-2 text-sm md:border md:border-border md:bg-card md:shadow-sm"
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

export { VenueHero }
export type { Fact }
