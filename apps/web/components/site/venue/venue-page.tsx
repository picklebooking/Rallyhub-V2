"use client"

import { useEffect, useMemo, useState } from "react"

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@workspace/ui/components/tabs"
import { cn } from "@workspace/ui/lib/utils"

import { SiteHeader } from "@/components/site/shell/site-header"
import { isBookingPreviewEnabled } from "@/lib/booking/preview"
import { buildConfirmationHref } from "@/lib/booking/confirmation"
import { buildDateRail, getManilaNow } from "@/lib/booking/dates"
import { pickDay, summarizeSelection, type GridState } from "@/lib/booking/availability-grid"
import {
  CLOSE_HOUR,
  OPEN_HOUR,
  SAMPLE_COURTS,
  countOpenCells,
  getSampleCellState,
  getSamplePrice,
} from "@/lib/booking/sample-availability"
import { SAMPLE_OPEN_PLAY_SESSIONS, getVenueDetails } from "@/lib/venues/sample-venue-details"
import { SAMPLE_VENUES } from "@/lib/venues/sample-venues"

import { AvailabilityGrid } from "./availability-grid"
import { DateRail } from "./date-rail"
import { MobileBooking } from "./mobile-booking"
import { SelectionBar } from "./selection-bar"
import { VenueAbout, VenueAboutPhone, VenueLocation } from "./venue-about"
import { VenueHero, VenueHeroPhone, type Fact } from "./venue-hero"
import { VenueOpenPlay, VenueOpenPlayPhone } from "./venue-open-play"

type VenuePageProps = {
  slug: string
  /** Server time in ms, so server and client render the same "today". */
  nowMs: number
}

const SECTION_LINKS = [
  { label: "Availability", href: "#availability" },
  { label: "Open Play", href: "#open-play" },
  { label: "About", href: "#about" },
  { label: "Location & hours", href: "#location" },
]

function peso(n: number): string {
  return `₱${n.toLocaleString("en-PH")}`
}

function VenuePage({ slug, nowMs }: VenuePageProps) {
  const venue = SAMPLE_VENUES.find((v) => v.id === slug) ?? SAMPLE_VENUES[0]!
  const now = useMemo(() => new Date(nowMs), [nowMs])
  const days = useMemo(() => buildDateRail(now), [now])
  const nowHour = getManilaNow(now).hour
  const openCounts = useMemo(() => days.map((d) => countOpenCells(d.index, nowHour)), [days, nowHour])

  const [state, setState] = useState<GridState>({ day: 0, selected: [], showPast: false })
  const [tab, setTab] = useState("book")
  const [section, setSection] = useState("availability")

  // Keep the section nav in step with manual scrolling, not just clicks.
  useEffect(() => {
    const ids = ["availability", "open-play", "about"]
    let frame = 0
    const update = () => {
      frame = 0
      const atBottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2
      let current = ids[0]!
      for (const id of ids) {
        const el = document.getElementById(id)
        if (el && el.getBoundingClientRect().top <= 120) current = id
      }
      if (atBottom) current = "about"
      // About and Location sit side by side, so a click on Location wins over "about".
      setSection((prev) => (prev === "location" && current === "about" ? prev : current))
    }
    const onScroll = () => {
      if (!frame) frame = window.requestAnimationFrame(update)
    }
    window.addEventListener("scroll", onScroll, { passive: true })
    return () => {
      window.removeEventListener("scroll", onScroll)
      if (frame) window.cancelAnimationFrame(frame)
    }
  }, [])
  const details = getVenueDetails(venue)

  const day = days[state.day] ?? days[0]!
  const getCellState = (court: number, hour: number) => getSampleCellState(state.day, court, hour, nowHour)
  const priceLabel = (hour: number) => {
    const p = getSamplePrice(hour, venue.pricePerHour)
    return p === null ? "Book" : peso(p)
  }

  const prices = Array.from({ length: CLOSE_HOUR - OPEN_HOUR + 1 }, (_, i) => getSamplePrice(OPEN_HOUR + i, venue.pricePerHour)).filter(
    (p): p is number => p !== null,
  )
  const fromPrice = prices.length > 0 ? Math.min(...prices) : null

  const facts: Fact[] = []
  // The grid shows SAMPLE_COURTS, so the facts strip uses the same count.
  const courtCount = String(SAMPLE_COURTS.length)
  facts.push({ k: "Courts", v: courtCount })
  const setting = venue.courtBadge.split("·")[0]?.trim()
  if (setting) facts.push({ k: "Setting", v: setting })
  facts.push({ k: "Rating", v: `${venue.rating.toFixed(1)} · ${venue.reviewCount} reviews` })
  if (fromPrice !== null) facts.push({ k: "From", v: `${peso(fromPrice)}/hr` })

  const tags = [setting, `${courtCount} courts`, venue.amenities[0]].filter((t): t is string => Boolean(t))

  const { count, detail } = summarizeSelection(
    state.selected,
    SAMPLE_COURTS.map((c) => c.name),
  )
  const hours = state.selected.map((k) => Number(k.split("|")[1]))
  const hourPrices = hours.map((h) => getSamplePrice(h, venue.pricePerHour))
  const total = count > 0 && hourPrices.every((p): p is number => p !== null) ? peso(hourPrices.reduce((a, b) => a + b, 0)) : undefined
  const titleBase = `${count} slot${count === 1 ? "" : "s"}`
  const href = buildConfirmationHref({ slug, date: day.iso, slots: state.selected })

  const onPickDay = (d: number) => setState((s) => pickDay(s, d))
  const clear = () => setState((s) => ({ ...s, selected: [] }))

  // Phone board: "Only need one spot?" nudge points at today's session with the fewest spots left.
  const nudgeSession = SAMPLE_OPEN_PLAY_SESSIONS.filter((s) => s.day === "TODAY" && s.spotsLeft > 0).sort(
    (a, b) => a.spotsLeft - b.spotsLeft,
  )[0]

  return (
    <div className="bg-surface-soft text-foreground min-h-svh font-sans md:bg-background">
      <div className="hidden md:block">
        <SiteHeader active="courts" variant="compact" />
      </div>

      <VenueHero facts={facts} venue={venue} />
      <VenueHeroPhone fromPrice={fromPrice} tags={tags} venue={venue} />

      {/* Desktop */}
      <nav aria-label="On this page" className="bg-background border-border sticky top-0 z-10 mt-7 hidden border-b md:block">
        <div className="mx-auto flex max-w-[1280px] gap-1 overflow-x-auto px-8">
          {SECTION_LINKS.map((l) => (
            <a
              aria-current={section === l.href.slice(1) ? "location" : undefined}
              className={cn(
                "border-b-[3px] px-3.5 py-4 text-[15px] outline-none focus-visible:ring-3 focus-visible:ring-inset focus-visible:ring-ring/50",
                section === l.href.slice(1) ? "border-primary text-primary font-bold" : "text-muted-foreground border-transparent font-semibold",
              )}
              href={l.href}
              key={l.label}
              onClick={() => setSection(l.href.slice(1))}
            >
              {l.label}
            </a>
          ))}
        </div>
      </nav>

      <div className="hidden md:block">
        <section className="mx-auto flex max-w-[1280px] scroll-mt-16 flex-col gap-[18px] px-8 pt-9" id="availability">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div className="flex flex-col gap-1">
              <h2 className="font-heading text-[34px] font-extrabold tracking-[-1px]">Pick your court and time</h2>
              <span className="text-muted-foreground text-sm">Select one or more slots, across any courts.</span>
            </div>
            <ul className="text-foreground/80 flex flex-wrap gap-3.5 text-[13px]">
              {[
                ["Available", "border-input bg-card"],
                ["Selected", "border-primary bg-primary"],
                ["Booked", "border-border bg-line-soft"],
                ["Open Play", "border-coral bg-coral-soft"],
              ].map(([label, sw]) => (
                <li className="flex items-center gap-1.5" key={label}>
                  <span aria-hidden="true" className={cn("size-3.5 rounded border", sw)} />
                  {label}
                </li>
              ))}
            </ul>
          </div>
          <DateRail days={days} onPick={onPickDay} openCounts={openCounts} value={state.day} />
          <AvailabilityGrid
            closeHour={CLOSE_HOUR}
            courts={SAMPLE_COURTS}
            dayLabel={day.longLabel}
            getCellState={getCellState}
            nowHour={nowHour}
            onChange={setState}
            openHour={OPEN_HOUR}
            priceLabel={priceLabel}
            state={state}
          />
          <span className="text-muted-foreground text-[13px]">Prices may differ for peak hours. All times in Philippine time.</span>
        </section>
        <section className="mx-auto flex max-w-[1280px] scroll-mt-16 flex-col gap-4 px-8 pt-14" id="open-play">
          <VenueOpenPlay sessions={SAMPLE_OPEN_PLAY_SESSIONS} />
        </section>
        <section className="mx-auto flex max-w-[1280px] flex-wrap items-start gap-6 px-8 pt-14 pb-36">
          <div className="min-w-0 flex-[3_1_520px] scroll-mt-16" id="about">
            <VenueAbout details={details} />
          </div>
          <div className="min-w-0 flex-[2_1_360px] scroll-mt-16" id="location">
            <VenueLocation details={details} venueName={venue.name} />
          </div>
        </section>
      </div>

      {/* Phone */}
      <Tabs className="gap-0 md:hidden" onValueChange={setTab} value={tab}>
        <TabsList
          className="bg-card border-border sticky top-0 z-10 grid h-auto w-full grid-cols-3 gap-0 rounded-none border-b px-2 py-0"
          variant="line"
        >
          {["book", "open-play", "about"].map((v) => (
            <TabsTrigger
              className="text-muted-foreground data-active:text-primary min-h-[52px] rounded-none text-[15px] font-semibold data-active:font-bold group-data-horizontal/tabs:after:bottom-0 group-data-horizontal/tabs:after:h-[3px] after:bg-primary"
              key={v}
              value={v}
            >
              {v === "book" ? "Book" : v === "open-play" ? "Open Play" : "About"}
            </TabsTrigger>
          ))}
        </TabsList>
        <TabsContent className="flex flex-col gap-4 pt-4 pb-36 text-base" value="book">
          <DateRail days={days} onPick={onPickDay} openCounts={openCounts} value={state.day} variant="phone" />
          <MobileBooking
            closeHour={CLOSE_HOUR}
            courts={SAMPLE_COURTS}
            getCellState={getCellState}
            nowHour={nowHour}
            onChange={setState}
            onOpenOpenPlay={() => setTab("open-play")}
            openHour={OPEN_HOUR}
            state={state}
          />
          {state.day === 0 && nudgeSession ? (
            <button
              className="bg-coral-soft focus-visible:ring-ring/50 mx-4 flex items-center justify-between gap-3 rounded-[20px] p-4 text-left outline-none focus-visible:ring-3"
              onClick={() => setTab("open-play")}
              type="button"
            >
              <span className="flex flex-col gap-0.5">
                <span className="text-[15px] font-bold">Only need one spot?</span>
                <span className="text-muted-foreground text-[13px]">
                  Open Play here at {nudgeSession.time} · {nudgeSession.spotsLeft} left
                </span>
              </span>
              <span className="bg-coral text-coral-foreground rounded-full px-3.5 py-2.5 text-[13px] font-bold">Join</span>
            </button>
          ) : null}
        </TabsContent>
        <TabsContent value="open-play">
          <VenueOpenPlayPhone sessions={SAMPLE_OPEN_PLAY_SESSIONS} />
        </TabsContent>
        <TabsContent value="about">
          <VenueAboutPhone details={details} venueName={venue.name} />
        </TabsContent>
      </Tabs>

      <SelectionBar
        count={count}
        detail={detail}
        href={href}
        previewEnabled={isBookingPreviewEnabled()}
        onClear={clear}
        phoneVisible={tab === "book"}
        title={`${titleBase} selected · ${day.longLabel}`}
        phoneTitle={`${titleBase} · ${day.longLabel}`}
        total={total}
      />
    </div>
  )
}

export { VenuePage }
