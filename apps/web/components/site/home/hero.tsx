"use client"

import { useState, type FormEvent } from "react"
import { useRouter } from "next/navigation"

import { RiArrowRightLine, RiSearchLine } from "@remixicon/react"

import { cn } from "@workspace/ui/lib/utils"

const CHIPS = [
  { label: "All", q: "" },
  { label: "Indoor", q: "Indoor" },
  { label: "Lights", q: "Lights" },
]

function CourtStage() {
  return (
    <div
      aria-hidden="true"
      className="rh-fade relative aspect-[4/5] w-full overflow-hidden rounded-[32px] bg-hero"
      style={{ animationDelay: ".2s" }}
    >
      <svg
        className="absolute inset-0 size-full text-hero-foreground/90"
        fill="none"
        preserveAspectRatio="xMidYMid slice"
        stroke="currentColor"
        strokeWidth="3"
        viewBox="0 0 400 500"
      >
        <rect height="440" rx="6" width="340" x="30" y="30" />
        <line strokeWidth="6" x1="30" x2="370" y1="250" y2="250" />
        <line x1="30" x2="370" y1="170" y2="170" />
        <line x1="30" x2="370" y1="330" y2="330" />
        <line x1="200" x2="200" y1="30" y2="170" />
        <line x1="200" x2="200" y1="330" y2="470" />
      </svg>
      <div className="absolute inset-0">
        <div className="rh-ball absolute top-0 left-1/2 -ml-5 size-10 rounded-full bg-ball">
          <span className="absolute top-[11px] left-2.5 size-1.5 rounded-full bg-ball-foreground/80" />
          <span className="absolute right-2.5 bottom-2.5 size-1.5 rounded-full bg-ball-foreground/80" />
        </div>
      </div>
      <span className="absolute top-[18px] left-[18px] rounded-full bg-card px-3.5 py-2 text-[13px] font-medium text-foreground">
        Rally in progress
      </span>
      <div className="absolute right-[18px] bottom-[18px] left-[18px] flex flex-wrap justify-between gap-2.5">
        <span className="inline-flex items-center gap-2 rounded-full bg-card px-3.5 py-2 text-sm font-semibold text-foreground">
          <span className="size-2.5 rounded-full bg-ball outline outline-2 outline-border" />
          Live court availability
        </span>
      </div>
    </div>
  )
}

function Hero() {
  const router = useRouter()
  const [query, setQuery] = useState("")

  function go(q: string) {
    const term = q.trim()
    router.push(term ? `/venues?q=${encodeURIComponent(term)}` : "/venues")
  }

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    go(query)
  }

  return (
    <section className="mx-auto grid max-w-[1280px] items-center gap-10 px-4 pt-10 pb-8 md:px-8 lg:grid-cols-[1.1fr_.9fr] lg:gap-12 lg:pt-14">
      <div>
        <p className="mb-5 inline-flex items-center text-sm font-semibold text-muted-foreground">
          Courts open across the network today
        </p>
        <h1 className="font-heading text-[clamp(38px,5.6vw,76px)] leading-[1.08] font-semibold tracking-[-0.02em] text-balance">
          <span className="block overflow-hidden pb-[.08em]">
            <span className="rh-rise inline-block">Book the court.</span>
          </span>
          <span className="block overflow-hidden pb-[.08em]">
            <span
              className="rh-rise inline-block"
              style={{ animationDelay: ".08s" }}
            >
              Fill the{" "}
              <span className="inline-block -rotate-[1.5deg] rounded-[.18em] bg-ball px-[.14em] text-ball-foreground">
                game.
              </span>
            </span>
          </span>
        </h1>
        <p
          className="rh-fade mt-6 max-w-[46ch] text-[17px] text-muted-foreground"
          style={{ animationDelay: ".3s" }}
        >
          Reserve a slot at any venue with one account. Open the spare spots and
          players join before you arrive.
        </p>
        <form
          className="rh-fade mt-8 flex max-w-[560px] items-center gap-2.5 rounded-full border border-border bg-card py-1.5 pr-1.5 pl-5 transition-shadow duration-300 focus-within:ring-4 focus-within:ring-ring/30"
          onSubmit={onSubmit}
          role="search"
          style={{ animationDelay: ".4s" }}
        >
          <RiSearchLine aria-hidden="true" className="size-5 shrink-0 text-muted-foreground" />
          <input
            aria-label="Search city or venue"
            className="min-w-0 flex-1 bg-transparent py-3 text-base font-medium text-foreground outline-none placeholder:text-muted-foreground"
            name="q"
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search city or venue"
            type="search"
            value={query}
          />
          <button
            className="group inline-flex min-h-11 shrink-0 items-center gap-2 rounded-full bg-primary px-5 text-[15px] font-semibold text-primary-foreground outline-none transition-colors hover:bg-primary/90 focus-visible:ring-3 focus-visible:ring-ring/50"
            type="submit"
          >
            <span className="hidden sm:inline">Find pickleball courts</span>
            <span className="sm:hidden">Find</span>
            <RiArrowRightLine className="size-4 transition-transform duration-300 group-hover:translate-x-1" />
          </button>
        </form>
        <div
          aria-label="Quick filters"
          className="rh-fade mt-[18px] flex flex-wrap gap-2"
          role="group"
          style={{ animationDelay: ".5s" }}
        >
          {CHIPS.map((chip) => (
            <button
              className={cn(
                "rounded-full border border-border bg-card px-3.5 py-2 text-sm font-medium outline-none transition-[transform,background-color] duration-300 hover:-translate-y-0.5 focus-visible:ring-3 focus-visible:ring-ring/50 motion-reduce:hover:translate-y-0"
              )}
              key={chip.label}
              onClick={() => go(chip.q)}
              type="button"
            >
              {chip.label}
            </button>
          ))}
        </div>
      </div>
      <CourtStage />
    </section>
  )
}

export { Hero }
