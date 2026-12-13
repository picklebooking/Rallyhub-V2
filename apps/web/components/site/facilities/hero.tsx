"use client"

import { motion, type Variants } from "framer-motion"
import { ArrowRightIcon, CheckIcon, UsersIcon } from "lucide-react"

import { cn } from "@workspace/ui/lib/utils"

import { Parallax, ParallaxLayer } from "@/components/site/home/scroll-fx"

const HEADLINE = "Your courts shouldn’t be booked in a chat thread."

const words: Variants = {
  hidden: {},
  shown: { transition: { staggerChildren: 0.055 } },
}
const word: Variants = {
  hidden: { opacity: 0, y: "0.6em" },
  shown: {
    opacity: 1,
    y: 0,
    transition: { type: "spring", stiffness: 260, damping: 26 },
  },
}

const CARD =
  "rounded-2xl border border-border bg-card p-3.5 text-left text-sm shadow-lg"

/** Sample moments from a day, drifting at different speeds beside the headline. */
function FloatingCard({
  children,
  className,
  distance,
}: {
  children: React.ReactNode
  className: string
  distance: number
}): React.JSX.Element {
  return (
    <Parallax className={cn("absolute", className)} distance={distance}>
      <motion.div
        animate={{ opacity: 1, scale: 1 }}
        className={CARD}
        initial={{ opacity: 0, scale: 0.85 }}
        transition={{ delay: 0.5, type: "spring", stiffness: 200, damping: 20 }}
      >
        {children}
      </motion.div>
    </Parallax>
  )
}

function FacilitiesHero(): React.JSX.Element {
  return (
    <section className="relative isolate overflow-x-clip px-4 pt-14 pb-10 text-center md:px-8 md:pt-24 md:pb-16">
      <ParallaxLayer direction="down" distance={120}>
        <div className="absolute -top-10 left-[8%] size-56 rounded-full bg-blue-soft blur-3xl md:size-80" />
        <div className="absolute top-40 right-[6%] size-40 rounded-full bg-ball/25 blur-3xl md:size-64" />
      </ParallaxLayer>

      <div
        aria-hidden="true"
        className="relative mx-auto hidden max-w-[1180px] xl:block"
      >
        <FloatingCard className="top-6 left-0" distance={70}>
          <b className="block">Court 2 · 7–8 PM</b>
          <span className="text-muted-foreground">Held while they pay</span>
        </FloatingCard>
        <FloatingCard className="top-56 left-6" distance={130}>
          <span className="flex items-center gap-2 font-semibold">
            <UsersIcon className="size-4 text-primary" /> Open Play 6/8
          </span>
        </FloatingCard>
        <FloatingCard className="top-10 right-0" distance={110}>
          <b className="block">Payment proof</b>
          <span className="rounded-full bg-warn-soft px-2 py-0.5 text-xs font-medium text-warn">
            Needs review
          </span>
        </FloatingCard>
        <FloatingCard className="top-60 right-8" distance={50}>
          <span className="flex items-center gap-2 font-semibold">
            <span className="grid size-6 place-items-center rounded-full bg-ball text-ball-foreground">
              <CheckIcon className="size-3.5" />
            </span>
            Booking confirmed
          </span>
        </FloatingCard>
      </div>

      <motion.h1
        animate="shown"
        aria-label={HEADLINE}
        className="relative mx-auto max-w-[16ch] font-heading text-[clamp(36px,6.4vw,72px)] leading-[1.08] font-semibold tracking-[-0.03em] text-balance"
        initial="hidden"
        variants={words}
      >
        {HEADLINE.split(" ").map((text, index) => (
          <span aria-hidden="true" key={index}>
            <motion.span className="inline-block" variants={word}>
              {text}
            </motion.span>{" "}
          </span>
        ))}
      </motion.h1>
      <motion.div
        animate={{ opacity: 1, y: 0 }}
        className="relative mt-5 flex flex-col items-center gap-6"
        initial={{ opacity: 0, y: 16 }}
        transition={{ delay: 0.45, duration: 0.5 }}
      >
        <p className="max-w-[52ch] text-lg text-muted-foreground">
          RallyHub gives players a page to book from, and gives you one screen
          for every court, payment and game.
        </p>
        <div className="flex flex-wrap justify-center gap-2.5">
          <a
            className="group inline-flex min-h-13 items-center gap-2 rounded-full bg-primary px-7 font-semibold text-primary-foreground transition-transform outline-none hover:-translate-y-0.5 focus-visible:ring-3 focus-visible:ring-ring/50"
            href="#request"
          >
            Request access
            <ArrowRightIcon
              aria-hidden="true"
              className="size-4 transition-transform group-hover:translate-x-1"
            />
          </a>
          <a
            className="inline-flex min-h-13 items-center rounded-full border border-border bg-background px-7 font-medium transition-colors outline-none hover:border-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
            href="#screens"
          >
            See the dashboard
          </a>
        </div>
      </motion.div>
    </section>
  )
}

export { FacilitiesHero }
