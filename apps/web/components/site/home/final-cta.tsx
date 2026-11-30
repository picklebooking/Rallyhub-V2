import Link from "next/link"
import { RiArrowRightLine } from "@remixicon/react"

import { REQUEST_ACCESS_HREF } from "@/lib/site/request-access"

function FinalCta() {
  return (
    <section className="mx-auto max-w-[1280px] px-4 pt-20 pb-16 md:px-8 md:pt-28">
      <div className="grid items-center gap-8 rounded-[40px] bg-ink-band p-[clamp(32px,6vw,80px)] text-hero-foreground lg:grid-cols-[1.4fr_1fr]">
        <div>
          <h2 className="font-heading text-[clamp(32px,4.6vw,56px)] leading-[1.1] font-bold tracking-[-0.03em] text-balance">
            Your next game is{" "}
            <em className="rounded-[.16em] bg-ball px-[.12em] text-ball-foreground not-italic">
              one tap
            </em>{" "}
            away.
          </h2>
          <p className="mt-[18px] max-w-[44ch] text-hero-muted">
            One account for every venue on the network. Players book faster,
            venues stay full.
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <Link
            className="group inline-flex min-h-12 items-center gap-2 rounded-full bg-ball px-6 text-[15px] font-semibold text-ball-foreground outline-none transition-colors hover:bg-ball/90 focus-visible:ring-3 focus-visible:ring-hero-foreground/60"
            href="/venues"
          >
            Book a court
            <RiArrowRightLine className="size-4 transition-transform duration-300 group-hover:translate-x-1" />
          </Link>
          {REQUEST_ACCESS_HREF ? (
            <a
              className="inline-flex min-h-12 items-center rounded-full border border-hero-foreground/35 px-6 text-[15px] font-semibold outline-none transition-colors hover:border-hero-foreground focus-visible:ring-3 focus-visible:ring-hero-foreground/60"
              href={REQUEST_ACCESS_HREF}
            >
              Request access
            </a>
          ) : null}
        </div>
      </div>
    </section>
  )
}

export { FinalCta }
