import Link from "next/link"
import { ArrowRightIcon } from "lucide-react"

import { Reveal } from "./reveal"
import { ScrollScale } from "./scroll-fx"
import { SectionDecor } from "./section-decor"

function FinalCta() {
  return (
    <section
      className="mx-auto max-w-[1280px] px-4 pt-20 pb-16 md:px-8 md:pt-28"
      id="final-cta"
    >
      <ScrollScale>
        <div className="relative isolate grid items-center gap-8 overflow-clip rounded-[28px] bg-hero p-8 text-hero-foreground md:rounded-[40px] md:p-[clamp(32px,6vw,80px)] lg:grid-cols-[1.4fr_1fr]">
          <SectionDecor zone="finalCta" />
          <Reveal className="relative">
            <h2 className="font-heading text-[clamp(32px,4.6vw,56px)] leading-[1.1] font-semibold tracking-[-0.03em] text-balance">
              Your next game starts here.
            </h2>
            <p className="mt-4 max-w-[44ch] text-base text-hero-muted">
              One account for every venue. Book your court, fill your game, and
              just show up.
            </p>
          </Reveal>
          <Reveal className="relative flex flex-wrap gap-3">
            <Link
              className="group inline-flex min-h-12 items-center gap-2 rounded-full bg-ball px-6 text-base font-semibold text-ball-foreground transition-colors outline-none hover:bg-ball/90 focus-visible:ring-3 focus-visible:ring-hero-foreground/60 motion-reduce:transition-none"
              href="/venues"
            >
              Book a court
              <ArrowRightIcon
                aria-hidden
                className="size-4 transition-transform duration-300 group-hover:translate-x-1 motion-reduce:transition-none"
              />
            </Link>
            <Link
              className="inline-flex min-h-12 items-center rounded-full border border-hero-foreground/60 px-6 text-base font-medium transition-colors outline-none hover:border-hero-foreground focus-visible:ring-3 focus-visible:ring-hero-foreground/60 motion-reduce:transition-none"
              href="/open-play"
            >
              Browse Open Play
            </Link>
          </Reveal>
        </div>
      </ScrollScale>
    </section>
  )
}

export { FinalCta }
