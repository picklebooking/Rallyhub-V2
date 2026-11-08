import Link from "next/link"

import { SAMPLE_CONTENT } from "@/lib/site/sample-content"

const FEATURE_HREFS = ["/venues", "/open-play", "#how-it-works", "/venues"]

// Phone board (MobileLander) uses shorter copy than desktop.
const PHONE_COPY = [
  { body: "Live availability from every partner venue, confirmed instantly.", cta: "Find a slot" },
  { body: "Claim a spot in a session that matches your level.", cta: "Browse sessions" },
  { body: "Your slot is locked in the moment you book.", cta: "How it works" },
  { body: "Indoor AC, shaded or outdoor, across Cebu.", cta: "Explore" },
]

function Features() {
  return (
    <section className="flex flex-col gap-4 pt-10 md:mx-auto md:pb-8 md:max-w-[1280px] md:gap-10 md:px-8 md:pt-24">
      <div className="flex flex-wrap items-end justify-between gap-4 px-4 md:px-0">
        <h2 className="font-heading max-w-[640px] text-[32px] leading-[1.05] font-extrabold tracking-[-1px] md:text-[52px] md:leading-none md:tracking-[-1.5px]">
          One app for every part of the game.
        </h2>
        <p className="text-muted-foreground hidden max-w-[380px] text-[17px] leading-relaxed md:block">
          From finding a court to filling your last spot, RallyHub handles it so you can just play.
        </p>
      </div>
      <div className="flex scroll-px-4 snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-1 md:grid md:grid-cols-[repeat(auto-fit,minmax(270px,1fr))] md:gap-5 md:overflow-visible md:px-0 md:pb-0">
        {SAMPLE_CONTENT.features.map((f, i) => (
          <Link
            className="border-border bg-card hover:border-ring group flex min-h-[220px] w-[260px] flex-none snap-start flex-col gap-2.5 rounded-3xl border p-5 outline-none transition-colors focus-visible:ring-3 focus-visible:ring-ring/50 md:min-h-[300px] md:w-auto md:gap-3.5 md:rounded-[28px] md:p-7"
            href={FEATURE_HREFS[i] ?? "/venues"}
            key={f.title}
          >
            <span className="bg-coral text-coral-foreground flex size-11 items-center justify-center rounded-[14px] md:size-[52px] md:rounded-2xl">
              <svg aria-hidden="true" className="size-[22px] md:size-6" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" viewBox="0 0 24 24">
                <path d={f.icon} />
              </svg>
            </span>
            <span className="font-heading text-[22px] font-extrabold md:text-[26px] md:tracking-[-0.5px]">{f.title}</span>
            <span className="text-muted-foreground text-sm leading-relaxed md:text-[15px] md:leading-[1.6]">
              <span className="md:hidden">{PHONE_COPY[i]?.body ?? f.body}</span>
              <span className="hidden md:inline">{f.body}</span>
            </span>
            <span className="text-primary mt-auto flex items-center justify-between text-sm font-bold md:text-[15px] md:text-foreground">
              <span>
                <span className="md:hidden">{PHONE_COPY[i]?.cta ?? f.cta} →</span>
                <span className="hidden md:inline">{f.cta}</span>
              </span>
              <span aria-hidden="true" className="bg-ink text-ink-foreground hidden size-10 items-center justify-center rounded-full transition-transform group-hover:translate-x-0.5 md:flex">
                →
              </span>
            </span>
          </Link>
        ))}
      </div>
    </section>
  )
}

export { Features }
