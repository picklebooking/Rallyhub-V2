"use client"

import { useState, useSyncExternalStore } from "react"
import Link from "next/link"
import {
  ArrowRightIcon,
  LinkIcon,
  MinusIcon,
  PlusIcon,
  UserIcon,
} from "lucide-react"

import { Button } from "@workspace/ui/components/button"
import { Switch } from "@workspace/ui/components/switch"
import { cn } from "@workspace/ui/lib/utils"

import { Reveal } from "./reveal"
import { SampleTag } from "./sample-tag"
import { SectionDecor } from "./section-decor"
import { SAMPLE_VENUES } from "./sample-venues"
import {
  MAX_SPOTS,
  MIN_SPOTS,
  SlotSelectionProvider,
  samplePrice,
  useOptionalSlotSelection,
  useSlotSelection,
} from "./slot-selection-context"

const VENUE = SAMPLE_VENUES[0]!
const COURTS = [
  { name: "Court 1", kind: "Indoor" },
  { name: "Court 2", kind: "Indoor" },
  { name: "Court 3", kind: "Covered" },
  { name: "Court 4", kind: "Covered" },
]
const HOURS = [6, 7, 8, 9, 16, 17, 18, 19, 20, 21]
const DAY_COUNT = 9
const WEEKDAY = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"]
const MONTH = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
]

const hourLabel = (h: number) => `${h % 12 || 12} ${h < 12 ? "AM" : "PM"}`
/** Made-up availability so the grid shows booked hours. */
const isBooked = (day: number, court: number, hour: number) =>
  (day * 7 + court * 3 + hour) % 5 === 0

const subscribeNever = () => () => {}
/** Today's date as a stable string. Empty on the server so hydration matches. */
const todaySnapshot = () => new Date().toDateString()

type DayInfo = { weekday: string; date: number; month: string }

function useDays(): DayInfo[] {
  const today = useSyncExternalStore(subscribeNever, todaySnapshot, () => "")
  if (!today) return []
  const start = new Date(today)
  return Array.from({ length: DAY_COUNT }, (_, i) => {
    const d = new Date(start)
    d.setDate(start.getDate() + i)
    return {
      weekday: WEEKDAY[d.getDay()]!,
      date: d.getDate(),
      month: MONTH[d.getMonth()]!,
    }
  })
}

function SeatRow({ spots }: { spots: number }) {
  return (
    <div aria-hidden="true" className="flex flex-wrap items-center gap-1.5">
      <span className="rh-seat grid size-8 place-items-center rounded-full bg-ball text-ball-foreground">
        <UserIcon className="size-4" />
      </span>
      {Array.from({ length: spots }, (_, i) => (
        <span
          className="rh-seat grid size-8 place-items-center rounded-full border-2 border-dashed border-input text-muted-foreground"
          key={i}
          style={{ animationDelay: `${(i + 1) * 70}ms` }}
        >
          <PlusIcon className="size-4" />
        </span>
      ))}
    </div>
  )
}

function SlotPreviewContent() {
  const [day, setDay] = useState(0)
  const [court, setCourt] = useState(1)
  const days = useDays()
  const {
    hours,
    totalPhp,
    openPlay,
    spots,
    picked,
    toggleHour,
    clearHours,
    setOpenPlay,
    setSpots,
  } = useSlotSelection()

  const current = days[day]
  const dayName =
    day === 0
      ? "Today"
      : current
        ? `${current.weekday}, ${current.month} ${current.date}`
        : ""
  const courtNames = [
    ...new Set([...picked].map((k) => COURTS[Number(k.split("-")[0])]!.name)),
  ]
  const status =
    hours === 0
      ? "Tap an open hour to start."
      : `${hours} ${hours === 1 ? "hour" : "hours"} on ${courtNames.join(", ")}${dayName ? ` · ${dayName}` : ""}${
          openPlay
            ? ` · ${spots} ${spots === 1 ? "spot" : "spots"} open to players`
            : ""
        }`

  return (
    <section
      aria-labelledby="slot-preview-heading"
      className="relative isolate overflow-clip"
      id="book"
    >
      <SectionDecor zone="book" />
      <div className="relative mx-auto max-w-[1280px] px-4 pt-20 md:px-8 md:pt-28">
        <Reveal className="mb-9 flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
          <h2
            className="max-w-[18ch] font-heading text-[clamp(30px,4.2vw,48px)] leading-[1.1] font-bold tracking-[-0.03em] text-balance"
            id="slot-preview-heading"
          >
            Pick a slot, then open the game
          </h2>
          <div className="grid gap-3">
            <SampleTag>{`Interactive preview · ${VENUE.name}`}</SampleTag>
            <p className="max-w-[44ch] text-base text-muted-foreground">
              Choose a day and the hours you want. Turn on Open Play and the
              spare spots fill while you get ready.
            </p>
          </div>
        </Reveal>
        <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start">
          <div className="grid min-w-0 gap-4 rounded-[28px] border border-border bg-card p-4 md:p-7">
            <div
              aria-label="Day"
              className="-mx-1 flex snap-x snap-proximity gap-2 overflow-x-auto px-1 pb-1 [scrollbar-width:none]"
              role="group"
            >
              {days.length === 0 ? <div className="h-[68px]" /> : null}
              {days.map((d, i) => (
                <button
                  aria-label={`${i === 0 ? "Today, " : ""}${d.weekday} ${d.month} ${d.date}`}
                  aria-pressed={i === day}
                  className={cn(
                    "grid min-h-[68px] w-16 shrink-0 snap-start place-content-center gap-0.5 rounded-[18px] border border-border bg-card text-center transition-colors duration-200 outline-none hover:border-primary focus-visible:ring-3 focus-visible:ring-ring/50 motion-reduce:transition-none",
                    i === day &&
                      "border-ink bg-ink text-ink-foreground hover:border-ink"
                  )}
                  key={i}
                  onClick={() => {
                    setDay(i)
                    clearHours()
                  }}
                  type="button"
                >
                  <small
                    className={cn(
                      "text-[13px] font-medium",
                      i === day ? "opacity-80" : "text-muted-foreground"
                    )}
                  >
                    {i === 0 ? "Today" : d.weekday}
                  </small>
                  <b className="font-heading text-[22px] leading-none font-bold">
                    {d.date}
                  </b>
                </button>
              ))}
            </div>

            <div
              aria-label="Court"
              className="flex gap-1.5 overflow-x-auto rounded-[18px] bg-muted p-1 [scrollbar-width:none]"
              role="group"
            >
              {COURTS.map((c, i) => (
                <button
                  aria-pressed={i === court}
                  className={cn(
                    "grid min-h-12 flex-1 shrink-0 place-content-center rounded-[14px] px-3.5 text-[15px] leading-tight font-semibold whitespace-nowrap transition-colors duration-200 outline-none focus-visible:ring-3 focus-visible:ring-ring/50 motion-reduce:transition-none",
                    i === court ? "bg-card shadow-sm" : "hover:bg-card/60"
                  )}
                  key={c.name}
                  onClick={() => setCourt(i)}
                  type="button"
                >
                  {c.name}
                  <small className="text-[13px] font-normal text-muted-foreground">
                    {c.kind}
                  </small>
                </button>
              ))}
            </div>

            <div
              aria-label="Hours"
              className="grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-5"
              role="group"
            >
              {HOURS.map((h) => {
                const booked = isBooked(day, court, h)
                const key = `${court}-${h}`
                const on = picked.has(key)
                return (
                  <button
                    aria-label={`${COURTS[court]!.name}, ${hourLabel(h)}, ${booked ? "booked" : `₱${samplePrice(h)}`}`}
                    aria-pressed={on}
                    className={cn(
                      "flex min-h-14 items-center justify-between gap-2 rounded-2xl border border-border bg-card px-3.5 text-left font-semibold transition-colors duration-200 outline-none hover:border-primary focus-visible:ring-3 focus-visible:ring-ring/50 motion-reduce:transition-none",
                      booked &&
                        "cursor-not-allowed border-transparent bg-muted text-muted-foreground hover:border-transparent",
                      on &&
                        "border-primary bg-primary text-primary-foreground hover:border-primary"
                    )}
                    disabled={booked}
                    key={h}
                    onClick={() => toggleHour(key)}
                    type="button"
                  >
                    <b className={cn(booked && "font-medium line-through")}>
                      {hourLabel(h)}
                    </b>
                    <span
                      className={cn(
                        "text-sm font-medium whitespace-nowrap",
                        on ? "text-primary-foreground" : "text-muted-foreground"
                      )}
                    >
                      {booked ? "Booked" : on ? "Added" : `₱${samplePrice(h)}`}
                    </span>
                  </button>
                )
              })}
            </div>
          </div>

          <aside
            aria-labelledby="slot-summary-heading"
            className="grid content-start gap-4 rounded-[28px] bg-muted p-5 md:p-6 lg:sticky lg:top-24"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3
                className="font-heading text-[22px] font-bold"
                id="slot-summary-heading"
              >
                Your booking
              </h3>
              <SampleTag>Sample prices</SampleTag>
            </div>
            <p
              aria-live="polite"
              className="min-h-12 text-base text-muted-foreground"
              role="status"
            >
              {status}
            </p>

            <label
              className="flex min-h-16 cursor-pointer items-center justify-between gap-4 rounded-[18px] border border-border bg-card px-4 py-3"
              htmlFor="open-play-switch"
            >
              <span className="grid">
                <b className="font-semibold">Open Play</b>
                <small className="text-sm text-muted-foreground">
                  Let other players fill your spare spots
                </small>
              </span>
              <Switch
                checked={openPlay}
                id="open-play-switch"
                onCheckedChange={setOpenPlay}
              />
            </label>

            {openPlay ? (
              <div className="grid gap-3 px-1">
                <div className="flex items-center justify-between gap-3">
                  <span className="grid">
                    <b className="font-semibold">Spots to share</b>
                    <small className="text-sm text-muted-foreground">
                      Open spots for other players
                    </small>
                  </span>
                  <div className="flex items-center gap-1">
                    <Button
                      aria-label="Fewer spots"
                      className="size-11 rounded-full"
                      disabled={spots <= MIN_SPOTS}
                      onClick={() => setSpots(spots - 1)}
                      size="icon"
                      type="button"
                      variant="outline"
                    >
                      <MinusIcon />
                    </Button>
                    <output
                      aria-live="off"
                      className="w-8 text-center font-heading text-xl font-bold tabular-nums"
                    >
                      {spots}
                    </output>
                    <Button
                      aria-label="More spots"
                      className="size-11 rounded-full"
                      disabled={spots >= MAX_SPOTS}
                      onClick={() => setSpots(spots + 1)}
                      size="icon"
                      type="button"
                      variant="outline"
                    >
                      <PlusIcon />
                    </Button>
                  </div>
                </div>
                <SeatRow spots={spots} />
                <p className="flex items-center gap-2 text-sm text-muted-foreground">
                  <LinkIcon aria-hidden="true" className="size-4 shrink-0" />
                  Listed in Open Play, with a join link to share.
                </p>
              </div>
            ) : null}

            <div className="flex items-baseline justify-between border-t border-dashed border-border pt-4">
              <span className="text-base text-muted-foreground">Total</span>
              <b className="font-heading text-[32px] font-bold tabular-nums">
                ₱{totalPhp}
              </b>
            </div>
            {hours === 0 ? (
              <Button
                className="min-h-12 rounded-full text-base"
                disabled
                type="button"
              >
                Continue
                <ArrowRightIcon />
              </Button>
            ) : (
              <Button asChild className="min-h-12 rounded-full text-base">
                <Link href="/venues">
                  Continue
                  <ArrowRightIcon />
                </Link>
              </Button>
            )}
            <p className="text-sm text-muted-foreground">
              Pay the venue directly. The venue confirms your booking.
            </p>
          </aside>
        </div>
      </div>
    </section>
  )
}

/**
 * Interactive preview of the booking grid with made-up availability. Nothing is sent anywhere.
 * Uses a page-level SlotSelectionProvider when one wraps it, otherwise provides its own.
 */
function SlotPreview() {
  const parent = useOptionalSlotSelection()
  return parent ? (
    <SlotPreviewContent />
  ) : (
    <SlotSelectionProvider>
      <SlotPreviewContent />
    </SlotSelectionProvider>
  )
}

export { SlotPreview }
