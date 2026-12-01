"use client"

import { Plus } from "lucide-react"

import { Button } from "@workspace/ui/components/button"

import { BTN } from "@/components/venue-admin/payments/button-styles"
import { ComingSoon } from "@/components/venue-admin/ui"

/** Support intro on the hero surface, with the venue name as the eyebrow. */
function SupportHero({
  venueName,
}: {
  venueName: string | undefined
}): React.JSX.Element {
  return (
    <section
      aria-labelledby="support-title"
      className="flex flex-wrap items-center justify-between gap-4 rounded-xl bg-hero p-5 text-hero-foreground"
    >
      <div className="min-w-0">
        <div className="text-xs font-semibold tracking-[0.08em] text-hero-muted uppercase">
          {venueName ?? "Venue support"}
        </div>
        <h1
          className="mt-1 font-heading text-3xl leading-[1.15] font-semibold tracking-[-0.01em] md:text-4xl"
          id="support-title"
        >
          Support center
        </h1>
        <p className="mt-1 text-hero-muted">
          Report anything your team cannot resolve and follow it to the end.
        </p>
      </div>
      <ComingSoon>
        <Button
          aria-disabled="true"
          className={`${BTN} bg-ball font-semibold text-ball-foreground hover:bg-ball/90 disabled:opacity-100`}
          disabled
          type="button"
        >
          <Plus className="size-4" />
          New ticket
        </Button>
      </ComingSoon>
    </section>
  )
}

export { SupportHero }
