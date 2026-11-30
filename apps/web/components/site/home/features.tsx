import Link from "next/link"
import { ArrowRightIcon } from "lucide-react"

import { HOME_CONTENT } from "@/lib/site/home-content"

const FEATURE_HREFS = ["/venues", "/open-play", "#how-it-works", "/venues"]

function Features() {
  return (
    <section className="flex flex-col gap-4 pt-10 md:mx-auto md:max-w-[1280px] md:gap-10 md:px-8 md:pt-24 md:pb-8">
      <div className="flex flex-wrap items-end justify-between gap-4 px-4 md:px-0">
        <h2 className="max-w-[640px] font-heading text-[32px] leading-[1.05] font-extrabold tracking-[-1px] md:text-[52px] md:leading-none md:tracking-[-1.5px]">
          One app for every part of the game.
        </h2>
        <p className="hidden max-w-[380px] text-[17px] leading-relaxed text-muted-foreground md:block">
          From finding a court to filling your last spot, RallyHub handles it so
          you can just play.
        </p>
      </div>
      <div className="flex snap-x snap-mandatory scroll-px-4 gap-3 overflow-x-auto px-4 pb-1 md:grid md:grid-cols-[repeat(auto-fit,minmax(270px,1fr))] md:gap-5 md:overflow-visible md:px-0 md:pb-0">
        {HOME_CONTENT.features.map((f, i) => (
          <Link
            className="group flex min-h-[220px] w-[260px] flex-none snap-start flex-col gap-2.5 rounded-3xl border border-border bg-card p-5 transition-[transform,border-color,box-shadow] duration-300 ease-out outline-none hover:-translate-y-1 hover:border-ring hover:shadow-lg motion-reduce:transition-none motion-reduce:hover:translate-y-0 focus-visible:ring-3 focus-visible:ring-ring/50 md:min-h-[300px] md:w-auto md:gap-3.5 md:rounded-[28px] md:p-7"
            href={FEATURE_HREFS[i] ?? "/venues"}
            key={f.title}
          >
            <span className="flex size-11 items-center justify-center rounded-[14px] bg-ball text-ball-foreground md:size-[52px] md:rounded-2xl">
              <svg
                aria-hidden="true"
                className="size-[22px] md:size-6"
                fill="none"
                stroke="currentColor"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
                viewBox="0 0 24 24"
              >
                <path d={f.icon} />
              </svg>
            </span>
            <span className="font-heading text-[22px] font-extrabold md:text-[26px] md:tracking-[-0.5px]">
              {f.title}
            </span>
            <span className="text-sm leading-relaxed text-muted-foreground md:text-[15px] md:leading-[1.6]">
              <span className="md:hidden">{f.body}</span>
              <span className="hidden md:inline">{f.body}</span>
            </span>
            <span className="mt-auto flex items-center justify-between text-sm font-bold text-primary md:text-[15px] md:text-foreground">
              <span>
                <span className="md:hidden">{f.cta} <ArrowRightIcon aria-hidden="true" className="inline size-4 align-[-0.15em]" /></span>
                <span className="hidden md:inline">{f.cta}</span>
              </span>
              <span
                aria-hidden="true"
                className="hidden size-10 items-center justify-center rounded-full bg-ink text-ink-foreground transition-transform group-hover:translate-x-0.5 md:flex"
              >
                <ArrowRightIcon className="size-4" />
              </span>
            </span>
          </Link>
        ))}
      </div>
    </section>
  )
}

export { Features }
