"use client"

import { useState, type FormEvent } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"

import { Input } from "@workspace/ui/components/input"
import { cn } from "@workspace/ui/lib/utils"

import { HOME_CONTENT } from "@/lib/site/home-content"

const QUICK_HREFS = ["/venues", "/open-play", "/venues"]

function BallArt({ className }: { className?: string }) {
  return (
    <svg aria-hidden="true" className={className} viewBox="0 0 200 200">
      <circle
        className="fill-ball stroke-ball-foreground"
        cx="100"
        cy="100"
        r="92"
        strokeWidth="4"
      />
      {[
        [70, 62, 9],
        [112, 50, 9],
        [140, 92, 9],
        [96, 98, 9],
        [56, 108, 8],
        [120, 140, 8],
        [80, 148, 7],
      ].map(([cx, cy, r]) => (
        <circle
          className="fill-ball-foreground"
          cx={cx}
          cy={cy}
          key={`${cx}-${cy}`}
          r={r}
        />
      ))}
    </svg>
  )
}

function SearchIcon() {
  return (
    <svg
      aria-hidden="true"
      className="size-5 shrink-0"
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeWidth="2"
      viewBox="0 0 24 24"
    >
      <circle cx="11" cy="11" r="7" />
      <path d="M20 20l-3.5-3.5" />
    </svg>
  )
}

function CheckBadge({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "flex flex-none items-center justify-center rounded-full bg-success text-hero-foreground",
        className
      )}
    >
      <svg
        aria-hidden="true"
        className="size-4 md:size-[18px]"
        fill="none"
        stroke="currentColor"
        strokeLinecap="round"
        strokeWidth="3"
        viewBox="0 0 24 24"
      >
        <path d="M5 12l5 5 9-10" />
      </svg>
    </span>
  )
}

function PhoneMockup() {
  return (
    <div className="relative h-[600px] w-[300px] rounded-[48px] bg-ink-band p-2.5 shadow-2xl">
      <div className="flex size-full flex-col gap-3 overflow-hidden rounded-[38px] bg-surface-soft px-4 pt-11 pb-4 text-foreground dark:bg-background">
        <span className="font-heading text-[22px] font-extrabold">
          How booking works
        </span>
        {HOME_CONTENT.steps.map((step) => (
          <div
            className="flex items-center gap-3 rounded-[18px] bg-card p-3.5"
            key={step.n}
          >
            <span className="flex size-9 flex-none items-center justify-center rounded-full bg-ink font-heading text-lg font-extrabold text-ink-foreground">
              {step.n}
            </span>
            <span className="flex flex-col gap-1">
              <span className="text-sm font-bold">{step.title}</span>
              <span className="text-xs text-muted-foreground">
                {step.phoneBody}
              </span>
            </span>
          </div>
        ))}
        <div className="mt-auto flex flex-col gap-1.5 rounded-[18px] bg-ink-band p-3.5 text-hero-foreground">
          <span className="text-[11px] font-bold tracking-[1px] text-ball">
            AFTER PAYMENT
          </span>
          <span className="text-sm font-bold">Tap “I’ve paid”</span>
          <span className="text-xs text-hero-muted">
            The venue reviews and confirms your booking.
          </span>
        </div>
      </div>
    </div>
  )
}

function Hero() {
  const router = useRouter()
  const [query, setQuery] = useState("")

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const q = query.trim()
    router.push(q ? `/venues?q=${encodeURIComponent(q)}` : "/venues")
  }

  return (
    <section className="px-3 pt-3 md:mx-auto md:max-w-[1280px] md:px-8 md:pt-0">
      <div className="relative flex flex-col gap-[18px] overflow-hidden rounded-[28px] bg-hero px-5 pt-7 pb-6 text-hero-foreground md:block md:rounded-[36px] md:p-16">
        {/* Desktop corner ring */}
        <svg
          aria-hidden="true"
          className="absolute -right-[140px] -bottom-[180px] hidden size-[520px] opacity-12 md:block"
          fill="none"
          stroke="currentColor"
          strokeWidth="3"
          viewBox="0 0 520 520"
        >
          <circle cx="260" cy="260" r="250" />
          <circle cx="260" cy="260" r="170" />
          <line x1="10" x2="510" y1="260" y2="260" />
        </svg>
        {/* Phone ball */}
        <BallArt className="absolute -top-10 -right-10 size-[150px] md:hidden" />

        <div className="relative flex flex-col gap-[18px] md:flex-row md:items-center md:gap-12">
          <div className="flex min-w-0 flex-col gap-[18px] md:flex-[1_1_520px] md:gap-6">
            <span className="relative inline-flex items-center gap-2 self-start rounded-full bg-hero-foreground/15 px-3 py-[7px] text-[13px] font-semibold md:px-3.5 md:py-2 md:text-sm">
              <span
                aria-hidden="true"
                className="hidden size-2 rounded-full bg-coral md:block"
              />
              Cebu&apos;s pickleball hub
            </span>
            <h1 className="relative font-heading text-[46px] leading-[0.98] font-extrabold tracking-[-1.5px] md:text-[76px] md:tracking-[-2px]">
              Your next{" "}
              <span className="inline-block -rotate-2 rounded-[14px] bg-coral px-2.5 text-coral-foreground md:rounded-[18px] md:px-3.5">
                rally
              </span>{" "}
              starts here.
            </h1>
            <p className="relative max-w-[500px] text-base leading-[1.55] text-hero-muted md:text-[19px] md:leading-relaxed">
              Pick your slots, tap “I’ve paid” after you pay, and the venue
              confirms your booking.
            </p>
            <form
              className="flex flex-col gap-2 md:max-w-[576px] md:flex-row md:rounded-full md:bg-hero-foreground md:p-2 md:shadow-xl"
              onSubmit={onSubmit}
              role="search"
            >
              <label className="flex min-h-[54px] min-w-0 flex-1 items-center gap-2.5 rounded-2xl bg-hero-foreground px-4 text-faint-foreground focus-within:ring-3 focus-within:ring-ring/50 md:rounded-full md:bg-transparent md:pr-0">
                <SearchIcon />
                <Input
                  aria-label="Search venues or areas"
                  className="h-auto flex-1 border-0 bg-transparent px-0 py-0 text-base font-medium text-ink-band shadow-none focus-visible:ring-0 md:text-base dark:bg-transparent"
                  name="q"
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search venues or areas"
                  type="text"
                  value={query}
                />
              </label>
              <button
                className="min-h-[54px] rounded-2xl bg-coral px-6 text-base font-bold text-coral-foreground transition-colors outline-none hover:bg-coral/90 focus-visible:ring-3 focus-visible:ring-hero-foreground/60 md:min-h-[52px] md:rounded-full md:text-[15px]"
                type="submit"
              >
                Find courts
              </button>
            </form>
            <div className="grid grid-cols-3 gap-2 md:max-w-[560px] md:gap-2.5">
              {HOME_CONTENT.quick.map((q, i) => (
                <Link
                  className="flex min-h-11 flex-col items-center gap-1.5 rounded-2xl bg-hero-foreground/15 px-1 py-3 text-center text-[11px] leading-tight font-semibold transition-colors outline-none hover:bg-hero-foreground/25 focus-visible:ring-3 focus-visible:ring-hero-foreground/60 md:gap-2 md:rounded-[20px] md:px-2 md:py-4 md:text-[13px]"
                  href={QUICK_HREFS[i] ?? "/venues"}
                  key={q.label}
                >
                  <span className="flex size-9 items-center justify-center rounded-[11px] bg-coral text-coral-foreground md:size-10 md:rounded-xl">
                    <svg
                      aria-hidden="true"
                      className="size-[18px] md:size-5"
                      fill="none"
                      stroke="currentColor"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth="2"
                      viewBox="0 0 24 24"
                    >
                      <path d={q.icon} />
                    </svg>
                  </span>
                  {q.label}
                </Link>
              ))}
            </div>
          </div>

          {/* Phone: manual payment and venue confirmation */}
          <div className="relative flex -rotate-[1.5deg] items-center gap-3 rounded-[18px] bg-card px-3.5 py-3 text-card-foreground shadow-lg md:hidden">
            <CheckBadge className="size-9" />
            <span className="flex flex-col">
              <span className="text-sm font-bold">After you pay</span>
              <span className="text-xs text-muted-foreground">
                Tap “I’ve paid”; the venue confirms.
              </span>
            </span>
          </div>

          {/* Desktop: phone mockup and floating cards */}
          <div className="relative hidden min-w-0 justify-center py-6 md:flex md:flex-[1_1_380px]">
            <BallArt className="absolute -top-2.5 right-[6%] size-[200px]" />
            <PhoneMockup />
            <div className="absolute top-[38%] left-0 flex items-center gap-2.5 rounded-[18px] bg-card px-3.5 py-3 text-card-foreground shadow-xl">
              <CheckBadge className="size-9" />
              <span className="flex flex-col">
                <span className="text-sm font-bold">
                  Pay the venue directly
                </span>
                <span className="text-xs text-muted-foreground">
                  Then tap “I’ve paid” in RallyHub.
                </span>
              </span>
            </div>
            <div className="absolute right-0 bottom-[14%] flex flex-col gap-1 rounded-[18px] bg-card px-3.5 py-3 text-card-foreground shadow-xl">
              <span className="text-xs text-muted-foreground">
                Booking status
              </span>
              <span className="font-heading text-base font-extrabold">
                Venue confirmation
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

export { Hero }
