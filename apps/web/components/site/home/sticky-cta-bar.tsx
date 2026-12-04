"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { ArrowRightIcon } from "lucide-react"

import { Button } from "@workspace/ui/components/button"
import { cn } from "@workspace/ui/lib/utils"

import { useSlotSelection } from "./slot-selection-context"

/** Watches an element by id and reports whether it is in view. Null until observed. */
function useInView(id: string): boolean | null {
  const [inView, setInView] = useState<boolean | null>(null)
  useEffect(() => {
    const el = document.getElementById(id)
    if (!el) return
    const observer = new IntersectionObserver(([entry]) => {
      if (entry) setInView(entry.isIntersecting)
    })
    observer.observe(el)
    return () => observer.disconnect()
  }, [id])
  return inView
}

/**
 * Phone-only bar fixed to the bottom. Shows once the hero search has scrolled
 * out of view and hides again while the final CTA is on screen.
 */
function StickyCtaBar() {
  const { hours, totalPhp, openPlay, spots } = useSlotSelection()
  const heroInView = useInView("hero-search")
  const finalCtaInView = useInView("final-cta")
  const visible = heroInView === false && !finalCtaInView

  const hasSelection = hours > 0
  const summary = hasSelection
    ? `${hours} ${hours === 1 ? "hour" : "hours"} · ₱${totalPhp}`
    : "Find a court"
  const detail = hasSelection
    ? openPlay
      ? `${spots} ${spots === 1 ? "spot" : "spots"} to fill`
      : "Pay the venue directly"
    : "Pay the venue directly"

  return (
    <section
      aria-label="Quick booking"
      className={cn(
        "fixed inset-x-0 bottom-0 z-20 border-t border-border bg-background px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-lg transition-transform duration-300 md:hidden motion-reduce:transition-none",
        visible ? "translate-y-0" : "invisible translate-y-full"
      )}
    >
      <div className="mx-auto flex max-w-[480px] items-center justify-between gap-3">
        <p
          aria-live="polite"
          className="min-w-0 font-sans text-base leading-tight font-semibold"
          role="status"
        >
          <span className="block truncate tabular-nums">{summary}</span>
          <span className="block truncate text-sm font-normal text-muted-foreground">
            {detail}
          </span>
        </p>
        <Button asChild className="min-h-12 shrink-0 rounded-full px-6 text-base">
          <Link href="/venues">
            {hasSelection ? "Continue" : "Book a court"}
            <ArrowRightIcon aria-hidden="true" />
          </Link>
        </Button>
      </div>
    </section>
  )
}

export { StickyCtaBar }
