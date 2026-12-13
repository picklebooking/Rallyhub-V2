"use client"

import { useState } from "react"
import { AnimatePresence, motion, type Variants } from "framer-motion"

import { cn } from "@workspace/ui/lib/utils"

import { Reveal } from "@/components/site/home/reveal"

import { Segmented } from "./segmented"

const MODES = [
  { id: "chat", label: "In the chat" },
  { id: "hub", label: "On RallyHub" },
] as const

const CHAT: { from: "player" | "venue"; text: string; note?: string }[] = [
  { from: "player", text: "hi po, open ba court bukas 7pm?" },
  { from: "venue", text: "check ko lang po" },
  { from: "player", text: "hello?? may iba kasing nagtatanong samin" },
  { from: "venue", text: "yes po, open. send na lang po payment" },
  {
    from: "player",
    text: "payment_screenshot.jpg",
    note: "₱700 · sent 10:42 PM",
  },
  { from: "player", text: "confirmed na po ba?" },
]

const STEPS = [
  ["1. Player picks an open hour", "Court 2 · Tomorrow · 7–8 PM"],
  ["2. The hour is held for them", "Nobody else can take it while they pay"],
  ["3. They pay your QR and upload proof", "The money goes straight to you"],
  ["4. You confirm", "Booked, on your calendar, player notified"],
] as const

const POINTS = {
  chat: [
    "Two people can be told the same hour is free.",
    "Payment screenshots get buried in the thread.",
    "Someone has to reply, even late at night.",
  ],
  hub: [
    "An hour can only be booked once.",
    "Each proof is attached to its booking.",
    "Players book any time, without waiting for a reply.",
  ],
}

const list: Variants = {
  hidden: {},
  shown: { transition: { staggerChildren: 0.28 } },
}
const item: Variants = {
  hidden: { opacity: 0, y: 14, scale: 0.96 },
  shown: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: { type: "spring", stiffness: 300, damping: 26 },
  },
}

/** Messages (or steps) play one after another once they scroll into view. */
const PLAY = {
  initial: "hidden",
  whileInView: "shown",
  viewport: { once: true, amount: 0.3 },
  variants: list,
} as const

function ChatThread(): React.JSX.Element {
  return (
    <motion.ul className="flex flex-col gap-2.5" {...PLAY}>
      {CHAT.map((message) => (
        <motion.li
          className={cn(
            "max-w-[85%] rounded-2xl px-4 py-2.5",
            message.from === "venue"
              ? "self-end bg-primary text-primary-foreground"
              : "self-start bg-card",
            message.note && "border border-dashed border-input py-3.5"
          )}
          key={message.text}
          variants={item}
        >
          {message.note ? (
            <>
              <b className="block break-all">{message.text}</b>
              <span className="text-sm text-muted-foreground">
                {message.note}
              </span>
            </>
          ) : (
            message.text
          )}
        </motion.li>
      ))}
    </motion.ul>
  )
}

function BookingSteps(): React.JSX.Element {
  return (
    <motion.ol className="flex flex-col gap-2.5" {...PLAY}>
      {STEPS.map(([title, detail], index) => (
        <motion.li
          className={cn(
            "rounded-2xl px-4 py-3.5",
            index === STEPS.length - 1
              ? "bg-ball text-ball-foreground"
              : "bg-card"
          )}
          key={title}
          variants={item}
        >
          <b className="block">{title}</b>
          <span
            className={
              index === STEPS.length - 1 ? "" : "text-muted-foreground"
            }
          >
            {detail}
          </span>
        </motion.li>
      ))}
    </motion.ol>
  )
}

function CompareStory(): React.JSX.Element {
  const [mode, setMode] = useState<"chat" | "hub">("chat")
  return (
    <section
      aria-label="One booking, two ways"
      className="mx-auto max-w-[1180px] px-4 py-10 md:px-8 md:py-16"
    >
      <Reveal className="mb-7 flex flex-wrap items-end justify-between gap-4">
        <h2 className="font-heading text-[clamp(28px,3.6vw,42px)] leading-[1.15] font-semibold tracking-[-0.02em]">
          One booking, two ways.
        </h2>
        <Segmented
          label="Compare"
          onChange={setMode}
          options={MODES}
          value={mode}
        />
      </Reveal>
      <Reveal
        className={cn(
          "rounded-[32px] p-4 transition-colors duration-500 md:p-10",
          mode === "chat" ? "bg-muted" : "bg-blue-soft"
        )}
        variant="scale"
      >
        <AnimatePresence initial={false} mode="wait">
          <motion.div
            animate={{ opacity: 1, x: 0 }}
            className="grid items-center gap-7 md:grid-cols-[1.3fr_1fr] md:gap-10"
            exit={{ opacity: 0, x: -24 }}
            initial={{ opacity: 0, x: 24 }}
            key={mode}
            transition={{ duration: 0.22 }}
          >
            <div className="md:min-h-[400px]">
              {mode === "chat" ? <ChatThread /> : <BookingSteps />}
            </div>
            <ul className="flex flex-col gap-3.5 text-lg font-medium">
              {POINTS[mode].map((point) => (
                <li key={point}>{point}</li>
              ))}
            </ul>
          </motion.div>
        </AnimatePresence>
      </Reveal>
    </section>
  )
}

export { CompareStory }
