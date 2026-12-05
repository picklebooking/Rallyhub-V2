"use client"

import { useState, useSyncExternalStore, type FormEvent } from "react"
import { useRouter } from "next/navigation"

import { CheckIcon, MapPinIcon, SearchIcon } from "lucide-react"

import { Button } from "@workspace/ui/components/button"
import { Input } from "@workspace/ui/components/input"
import { cn } from "@workspace/ui/lib/utils"

import { GameTicket } from "./game-ticket"
import { useHomeFilters } from "./home-filter-context"
import { SectionDecor } from "./section-decor"
import { FILTER_OPTIONS } from "./sample-venues"

const BASE_DAYS = ["Today", "Tomorrow"]

const subscribeNever = () => () => {}

function laterDaysSnapshot(): string {
  const formatter = new Intl.DateTimeFormat(undefined, { weekday: "long" })
  return [2, 3]
    .map((offset) => {
      const date = new Date()
      date.setDate(date.getDate() + offset)
      return formatter.format(date)
    })
    .join("|")
}

/** Today, Tomorrow, then the next two weekday names. Weekdays are empty on the server so hydration matches. */
function useDayLabels(): string[] {
  const later = useSyncExternalStore(
    subscribeNever,
    laterDaysSnapshot,
    () => ""
  )
  return later ? [...BASE_DAYS, ...later.split("|")] : BASE_DAYS
}

function HeroContent() {
  const router = useRouter()
  const [query, setQuery] = useState("")
  const days = useDayLabels()
  const {
    activeFilters,
    toggleFilter,
    selectedDay,
    setSelectedDay,
    matchCount,
    totalCount,
    venuesAreSample,
  } = useHomeFilters()

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const term = query.trim()
    router.push(term ? `/venues?q=${encodeURIComponent(term)}` : "/venues")
  }

  return (
    <section
      aria-labelledby="home-hero-title"
      className="relative isolate overflow-clip bg-hero text-hero-foreground"
    >
      <SectionDecor zone="hero" />
      <div className="relative mx-auto grid max-w-[1280px] gap-7 px-4 pt-7 pb-10 md:px-8 lg:grid-cols-[minmax(0,1.08fr)_minmax(0,.92fr)] lg:items-center lg:gap-14 lg:pt-16 lg:pb-20">
        <div className="min-w-0">
          <h1
            className="rh-rise font-heading text-[clamp(40px,10.5vw,76px)] leading-[1.02] font-bold tracking-[-0.035em] text-balance"
            id="home-hero-title"
          >
            Book the court. Fill the game.
          </h1>
          <p className="rh-rise mt-3.5 max-w-[46ch] text-base text-hero-muted [--rise-delay:70ms] md:text-[17px]">
            One account for every venue on RallyHub. Reserve a slot, open the
            spare spots, and players join before you arrive.
          </p>

          <form
            className="rh-rise mt-6 grid gap-2 rounded-3xl bg-card p-2 text-card-foreground shadow-lg [--rise-delay:140ms] lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center"
            id="hero-search"
            onSubmit={onSubmit}
            role="search"
          >
            <label className="flex min-h-[52px] items-center gap-2.5 rounded-2xl bg-muted px-3.5 focus-within:ring-3 focus-within:ring-ring/50">
              <MapPinIcon
                aria-hidden="true"
                className="size-5 shrink-0 text-muted-foreground"
              />
              <Input
                aria-label="City or venue"
                autoComplete="off"
                className="h-12 rounded-none border-0 bg-transparent px-0 text-base font-medium shadow-none hover:border-0 focus-visible:ring-0 md:text-base"
                enterKeyHint="search"
                name="q"
                onChange={(event) => setQuery(event.target.value)}
                placeholder="City or venue"
                type="search"
                value={query}
              />
            </label>
            <div
              aria-label="When"
              className="-mx-2 flex gap-1.5 overflow-x-auto px-2 pb-0.5 [scrollbar-width:none] lg:order-3 lg:col-span-full lg:mx-0 lg:px-1 lg:pb-1 [&::-webkit-scrollbar]:hidden"
              role="group"
            >
              {days.map((label, index) => (
                <button
                  aria-pressed={selectedDay === index}
                  className={cn(
                    "inline-flex min-h-11 shrink-0 items-center rounded-full border px-4 text-[15px] font-semibold transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50 motion-reduce:transition-none",
                    selectedDay === index
                      ? "border-ink bg-ink text-ink-foreground"
                      : "border-border bg-card hover:bg-muted"
                  )}
                  key={label}
                  onClick={() => setSelectedDay(index)}
                  type="button"
                >
                  {label}
                </button>
              ))}
            </div>
            <Button
              className="min-h-[52px] w-full rounded-full text-base lg:order-2 lg:w-auto lg:px-7"
              type="submit"
            >
              <SearchIcon aria-hidden="true" />
              Find courts
            </Button>
          </form>
          <p className="rh-rise mt-3 text-sm text-hero-muted [--rise-delay:140ms]">
            Day chips are a preview. They don&apos;t filter results yet.
          </p>

          {venuesAreSample ? (
            <>
              <div
                aria-label="Court filters"
                className="-mx-4 mt-4 flex gap-2 overflow-x-auto px-4 pb-0.5 [scrollbar-width:none] md:-mx-8 md:px-8 lg:mx-0 lg:flex-wrap lg:px-0 [&::-webkit-scrollbar]:hidden"
                role="group"
              >
                {FILTER_OPTIONS.map((filter) => {
                  const pressed = activeFilters.includes(filter)
                  return (
                    <button
                      aria-pressed={pressed}
                      className={cn(
                        "inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-full border px-4 text-[15px] font-semibold transition-colors outline-none focus-visible:ring-3 focus-visible:ring-hero-foreground/70 motion-reduce:transition-none",
                        pressed
                          ? "border-ball bg-ball text-ball-foreground"
                          : "border-hero-foreground/40 text-hero-foreground hover:bg-hero-foreground/10"
                      )}
                      key={filter}
                      onClick={() => toggleFilter(filter)}
                      type="button"
                    >
                      {pressed ? (
                        <CheckIcon aria-hidden="true" className="size-4" />
                      ) : null}
                      {filter}
                    </button>
                  )
                })}
              </div>
              <p
                aria-live="polite"
                className="mt-3 min-h-[22px] text-sm text-hero-muted"
                role="status"
              >
                {matchCount} of {totalCount} sample venues match
                {activeFilters.length > 0
                  ? `: ${activeFilters.join(", ")}`
                  : ""}
                .
              </p>
            </>
          ) : null}
        </div>
        <GameTicket />
      </div>
    </section>
  )
}

function Hero() {
  return <HeroContent />
}

export { Hero }
