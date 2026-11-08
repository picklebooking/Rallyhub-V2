"use client"

import { useState, type FormEvent } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"

import { Input } from "@workspace/ui/components/input"
import { cn } from "@workspace/ui/lib/utils"

import { SAMPLE_CONTENT } from "@/lib/site/sample-content"

const QUICK_HREFS = ["/venues", "/open-play", "/venues", "/venues?when=tonight"]

const AVATARS = [
  { initials: "JM", className: "bg-coral-soft text-coral-soft-foreground" },
  { initials: "KC", className: "bg-hero-muted text-ink-band" },
  { initials: "RL", className: "bg-coral text-coral-foreground" },
  { initials: "+", className: "bg-hero-foreground text-ink-band" },
]

function BallArt({ className }: { className?: string }) {
  return (
    <svg aria-hidden="true" className={className} viewBox="0 0 200 200">
      <circle className="fill-ball stroke-ball-foreground" cx="100" cy="100" r="92" strokeWidth="4" />
      {[
        [70, 62, 9],
        [112, 50, 9],
        [140, 92, 9],
        [96, 98, 9],
        [56, 108, 8],
        [120, 140, 8],
        [80, 148, 7],
      ].map(([cx, cy, r]) => (
        <circle className="fill-ball-foreground" cx={cx} cy={cy} key={`${cx}-${cy}`} r={r} />
      ))}
    </svg>
  )
}

function SearchIcon() {
  return (
    <svg aria-hidden="true" className="size-5 shrink-0" fill="none" stroke="currentColor" strokeLinecap="round" strokeWidth="2" viewBox="0 0 24 24">
      <circle cx="11" cy="11" r="7" />
      <path d="M20 20l-3.5-3.5" />
    </svg>
  )
}

function CheckBadge({ className }: { className?: string }) {
  return (
    <span className={cn("bg-success text-hero-foreground flex flex-none items-center justify-center rounded-full", className)}>
      <svg aria-hidden="true" className="size-4 md:size-[18px]" fill="none" stroke="currentColor" strokeLinecap="round" strokeWidth="3" viewBox="0 0 24 24">
        <path d="M5 12l5 5 9-10" />
      </svg>
    </span>
  )
}

function PhoneMockup() {
  return (
    <div className="bg-ink-band relative h-[600px] w-[300px] rounded-[48px] p-2.5 shadow-2xl">
      <div className="bg-surface-soft dark:bg-background text-foreground flex size-full flex-col gap-3 overflow-hidden rounded-[38px] px-4 pt-11 pb-4">
        <div className="flex items-center justify-between">
          <span className="font-heading text-[22px] font-extrabold">Tonight</span>
          <span className="bg-card rounded-full px-2.5 py-1.5 text-xs font-semibold">IT Park ▾</span>
        </div>
        <div className="flex gap-1.5">
          <span className="bg-ink text-ink-foreground rounded-full px-3 py-[7px] text-xs font-bold">Courts</span>
          <span className="bg-card rounded-full px-3 py-[7px] text-xs font-semibold">Open Play</span>
        </div>
        {SAMPLE_CONTENT.phoneSlots.map((s) => (
          <div className="bg-card flex flex-col gap-2 rounded-[18px] p-3" key={s.venue}>
            <div className="flex justify-between">
              <span className="text-sm font-bold">{s.venue}</span>
              <span className="text-muted-foreground text-xs">{s.court}</span>
            </div>
            <div className="flex gap-1.5">
              {s.times.map((tm) => (
                <span
                  className={cn(
                    "rounded-full px-2.5 py-1.5 text-xs",
                    tm.available ? "bg-ball text-ball-foreground font-bold" : "bg-line-soft text-disabled-foreground font-semibold line-through",
                  )}
                  key={tm.label}
                >
                  {tm.label}
                </span>
              ))}
            </div>
          </div>
        ))}
        <div className="bg-ink-band text-hero-foreground mt-auto flex flex-col gap-2.5 rounded-[18px] p-3.5">
          <span className="text-ball text-[11px] font-bold tracking-[1px]">OPEN PLAY · 7:00 PM</span>
          <span className="text-[15px] font-bold">Intermediate doubles</span>
          <div className="flex items-center justify-between">
            <span className="flex">
              {AVATARS.map((a, i) => (
                <span
                  className={cn("border-ink-band flex size-7 items-center justify-center rounded-full border-2 text-[11px] font-extrabold", a.className, i > 0 && "-ml-2")}
                  key={a.initials}
                >
                  {a.initials}
                </span>
              ))}
            </span>
            <span className="bg-ball text-ball-foreground rounded-full px-3 py-[7px] text-xs font-bold">Join · 2 left</span>
          </div>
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
      <div className="bg-hero text-hero-foreground relative flex flex-col gap-[18px] overflow-hidden rounded-[28px] px-5 pt-7 pb-6 md:block md:rounded-[36px] md:p-16">
        {/* Desktop corner ring */}
        <svg aria-hidden="true" className="absolute -right-[140px] -bottom-[180px] hidden size-[520px] opacity-12 md:block" fill="none" stroke="currentColor" strokeWidth="3" viewBox="0 0 520 520">
          <circle cx="260" cy="260" r="250" />
          <circle cx="260" cy="260" r="170" />
          <line x1="10" x2="510" y1="260" y2="260" />
        </svg>
        {/* Phone ball */}
        <BallArt className="absolute -top-10 -right-10 size-[150px] md:hidden" />

        <div className="relative flex flex-col gap-[18px] md:flex-row md:items-center md:gap-12">
          <div className="flex min-w-0 flex-col gap-[18px] md:flex-[1_1_520px] md:gap-6">
            <span className="bg-hero-foreground/15 relative inline-flex items-center gap-2 self-start rounded-full px-3 py-[7px] text-[13px] font-semibold md:px-3.5 md:py-2 md:text-sm">
              <span aria-hidden="true" className="bg-coral hidden size-2 rounded-full md:block" />
              Cebu&apos;s pickleball hub
            </span>
            <h1 className="font-heading relative text-[46px] leading-[0.98] font-extrabold tracking-[-1.5px] md:text-[76px] md:tracking-[-2px]">
              Your next{" "}
              <span className="bg-coral text-coral-foreground inline-block -rotate-2 rounded-[14px] px-2.5 md:rounded-[18px] md:px-3.5">rally</span> starts here.
            </h1>
            <p className="text-hero-muted relative max-w-[500px] text-base leading-[1.55] md:text-[19px] md:leading-relaxed">
              <span className="md:hidden">Book courts with live availability and jump into Open Play when you&apos;re short a fourth.</span>
              <span className="hidden md:inline">Book courts at the best venues in the metro, see what&apos;s open in real time, and jump into Open Play when you&apos;re short a fourth.</span>
            </p>
            <form
              className="flex flex-col gap-2 md:max-w-[576px] md:flex-row md:rounded-full md:bg-hero-foreground md:p-2 md:shadow-xl"
              onSubmit={onSubmit}
              role="search"
            >
              <label className="bg-hero-foreground text-faint-foreground focus-within:ring-ring/50 flex min-h-[54px] min-w-0 flex-1 items-center gap-2.5 rounded-2xl px-4 focus-within:ring-3 md:rounded-full md:bg-transparent md:pr-0">
                <SearchIcon />
                <Input
                  aria-label="Search venues or areas"
                  className="text-ink-band h-auto flex-1 border-0 bg-transparent px-0 py-0 text-base font-medium md:text-base shadow-none focus-visible:ring-0 dark:bg-transparent"
                  name="q"
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search venues or areas"
                  type="text"
                  value={query}
                />
              </label>
              <button
                className="bg-coral text-coral-foreground hover:bg-coral/90 min-h-[54px] rounded-2xl px-6 text-base font-bold outline-none transition-colors focus-visible:ring-3 focus-visible:ring-hero-foreground/60 md:min-h-[52px] md:rounded-full md:text-[15px]"
                type="submit"
              >
                Find courts
              </button>
            </form>
            <div className="grid grid-cols-4 gap-2 md:max-w-[560px] md:gap-2.5">
              {SAMPLE_CONTENT.quick.map((q, i) => (
                <Link
                  className="bg-hero-foreground/15 hover:bg-hero-foreground/25 flex min-h-11 flex-col items-center gap-1.5 rounded-2xl px-1 py-3 text-center text-[11px] leading-tight font-semibold outline-none transition-colors focus-visible:ring-3 focus-visible:ring-hero-foreground/60 md:gap-2 md:rounded-[20px] md:px-2 md:py-4 md:text-[13px]"
                  href={QUICK_HREFS[i] ?? "/venues"}
                  key={q.label}
                >
                  <span className="bg-coral text-coral-foreground flex size-9 items-center justify-center rounded-[11px] md:size-10 md:rounded-xl">
                    <svg aria-hidden="true" className="size-[18px] md:size-5" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" viewBox="0 0 24 24">
                      <path d={q.icon} />
                    </svg>
                  </span>
                  {q.label === "Open tonight" ? (
                    <>
                      <span className="md:hidden">Tonight</span>
                      <span className="hidden md:inline">Open tonight</span>
                    </>
                  ) : (
                    q.label
                  )}
                </Link>
              ))}
            </div>
          </div>

          {/* Phone: single booked card */}
          <div className="bg-card text-card-foreground relative flex -rotate-[1.5deg] items-center gap-3 rounded-[18px] px-3.5 py-3 shadow-lg md:hidden">
            <CheckBadge className="size-9" />
            <span className="flex flex-col">
              <span className="text-sm font-bold">Court 2 booked · 7 PM</span>
              <span className="text-muted-foreground text-xs">Baseline Club · confirmed</span>
            </span>
          </div>

          {/* Desktop: phone mockup and floating cards */}
          <div className="relative hidden min-w-0 justify-center py-6 md:flex md:flex-[1_1_380px]">
            <BallArt className="absolute -top-2.5 right-[6%] size-[200px]" />
            <PhoneMockup />
            <div className="bg-card text-card-foreground absolute top-[38%] left-0 flex items-center gap-2.5 rounded-[18px] px-3.5 py-3 shadow-xl">
              <CheckBadge className="size-9" />
              <span className="flex flex-col">
                <span className="text-sm font-bold">Court 2 booked</span>
                <span className="text-muted-foreground text-xs">Baseline Club · 7 PM</span>
              </span>
            </div>
            <div className="bg-card text-card-foreground absolute right-0 bottom-[14%] flex flex-col gap-1 rounded-[18px] px-3.5 py-3 shadow-xl">
              <span className="text-muted-foreground text-xs">Open Play · 7:30 PM</span>
              <span className="font-heading text-xl font-extrabold">2 spots left</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

export { Hero }
