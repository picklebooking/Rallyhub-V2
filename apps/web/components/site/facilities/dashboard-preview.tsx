"use client"

import { useState } from "react"
import { AnimatePresence, motion } from "framer-motion"

import { cn } from "@workspace/ui/lib/utils"

import { Reveal } from "@/components/site/home/reveal"
import { ScrollScale } from "@/components/site/home/scroll-fx"

import { Segmented } from "./segmented"

const SCREENS = [
  {
    id: "calendar",
    label: "Calendar",
    note: "Every court for the day, with Open Play and maintenance on the same view.",
  },
  {
    id: "bookings",
    label: "Bookings",
    note: "Search every booking and see who has paid.",
  },
  {
    id: "review",
    label: "Payment review",
    note: "Open the proof next to the booking, then confirm or reject it.",
  },
  {
    id: "openplay",
    label: "Open Play",
    note: "Host games, set the slots and share the link.",
  },
  { id: "team", label: "Team", note: "Decide who can see which venue." },
] as const

type ScreenId = (typeof SCREENS)[number]["id"]
type Tone = "ok" | "wait" | "soft"

const TONE: Record<Tone, string> = {
  ok: "bg-ok-soft text-ok",
  wait: "bg-warn-soft text-warn",
  soft: "bg-blue-soft text-blue-soft-foreground",
}

/** Sample rows only; nothing here is a real booking or person. */
const ROWS: Record<
  Exclude<ScreenId, "calendar">,
  [string, string, string, Tone][]
> = {
  bookings: [
    ["J. Cruz", "Court 2 · 7–9 PM · ₱1,400", "Confirmed", "ok"],
    ["A. Reyes", "Court 1 · 8–9 PM · ₱700", "Confirmed", "ok"],
    ["M. Santos", "Court 1 · 5–7 PM · ₱1,400", "Confirmed", "ok"],
    ["Walk-in", "Court 3 · 9–10 PM · ₱700", "Added by staff", "soft"],
  ],
  review: [
    [
      "K. Lim",
      "Court 2 · 6–7 PM · ₱700 · proof attached",
      "Needs review",
      "wait",
    ],
    [
      "R. Tan",
      "Court 1 · Tomorrow 7 AM · ₱700 · proof attached",
      "Needs review",
      "wait",
    ],
    ["D. Uy", "Court 3 · Tomorrow 8 AM · ₱700", "Waiting for payment", "soft"],
  ],
  openplay: [
    [
      "Friday night doubles",
      "Court 3 · 5–7 PM · 6 of 8 joined",
      "2 spots left",
      "soft",
    ],
    [
      "Saturday beginners",
      "Courts 1–2 · 8–10 AM · 12 of 12 joined",
      "Full",
      "ok",
    ],
  ],
  team: [
    ["Owner", "Whole business", "Owner", "soft"],
    ["Front desk", "One venue", "Staff", "ok"],
    ["weekend@example.com", "Invite sent", "Pending", "wait"],
  ],
}

const OPEN = "border border-dashed border-input text-muted-foreground"
const BOOKED = "bg-blue-soft text-blue-soft-foreground"
const PLAY = "bg-ball text-ball-foreground"

const CALENDAR: [string, [string, string][]][] = [
  [
    "5 PM",
    [
      ["M. Santos", BOOKED],
      ["Open", OPEN],
      ["Open Play 6/8", PLAY],
    ],
  ],
  [
    "6 PM",
    [
      ["M. Santos", BOOKED],
      ["Needs review", TONE.wait],
      ["Open Play 6/8", PLAY],
    ],
  ],
  [
    "7 PM",
    [
      ["Open", OPEN],
      ["J. Cruz", BOOKED],
      ["Maintenance", "bg-muted"],
    ],
  ],
  [
    "8 PM",
    [
      ["A. Reyes", BOOKED],
      ["J. Cruz", BOOKED],
      ["Open", OPEN],
    ],
  ],
]

const enter = (index: number) => ({
  initial: { opacity: 0, y: 10 },
  animate: { opacity: 1, y: 0 },
  transition: { delay: index * 0.05 },
})

function CalendarScreen(): React.JSX.Element {
  return (
    <div className="overflow-x-auto">
      <div className="grid min-w-[520px] grid-cols-[72px_repeat(3,minmax(0,1fr))] gap-2 text-sm">
        <span />
        <b>Court 1</b>
        <b>Court 2</b>
        <b>Court 3</b>
        {CALENDAR.map(([time, cells], row) => (
          <motion.div className="contents" key={time}>
            <span className="self-center text-muted-foreground">{time}</span>
            {cells.map(([text, tone], column) => (
              <motion.span
                className={cn("rounded-xl p-3.5", tone)}
                key={column}
                {...enter(row + column)}
              >
                {text}
              </motion.span>
            ))}
          </motion.div>
        ))}
      </div>
    </div>
  )
}

function RowsScreen({
  id,
}: {
  id: Exclude<ScreenId, "calendar">
}): React.JSX.Element {
  return (
    <ul className="flex flex-col gap-2.5">
      {ROWS[id].map(([name, detail, tag, tone], index) => (
        <motion.li
          className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-border px-4 py-3.5"
          key={name}
          {...enter(index)}
        >
          <span className="min-w-0">
            <b className="block break-words">{name}</b>
            <span className="block text-sm text-muted-foreground">
              {detail}
            </span>
          </span>
          <span
            className={cn(
              "rounded-full px-3 py-1 text-[13px] font-medium",
              TONE[tone]
            )}
          >
            {tag}
          </span>
        </motion.li>
      ))}
    </ul>
  )
}

function DashboardPreview(): React.JSX.Element {
  const [id, setId] = useState<ScreenId>("calendar")
  const screen = SCREENS.find((s) => s.id === id) ?? SCREENS[0]
  return (
    <section
      className="mx-auto flex max-w-[1180px] scroll-mt-20 flex-col items-start gap-6 px-4 py-10 md:px-8 md:py-16"
      id="screens"
    >
      <Reveal>
        <h2 className="font-heading text-[clamp(28px,3.6vw,42px)] leading-[1.15] font-semibold tracking-[-0.02em]">
          What you run your day from.
        </h2>
      </Reveal>
      <Segmented
        label="Dashboard screens"
        onChange={setId}
        options={SCREENS}
        value={id}
      />
      <ScrollScale className="w-full" from={0.9}>
        <div className="overflow-hidden rounded-3xl border border-border bg-card shadow-2xl">
          <div className="flex flex-wrap justify-between gap-2 border-b border-border px-5 py-3.5">
            <b>{screen.label}</b>
            <span className="text-[13px] text-muted-foreground">
              Sample data
            </span>
          </div>
          <div className="min-h-[340px] p-4 md:p-7">
            <AnimatePresence initial={false} mode="wait">
              <motion.div
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                initial={{ opacity: 0 }}
                key={id}
                transition={{ duration: 0.15 }}
              >
                {id === "calendar" ? (
                  <CalendarScreen />
                ) : (
                  <RowsScreen id={id} />
                )}
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </ScrollScale>
      <p aria-live="polite" className="text-muted-foreground">
        {screen.note}
      </p>
    </section>
  )
}

export { DashboardPreview }
