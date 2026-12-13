"use client"

import { AnimatePresence, motion, useReducedMotion } from "framer-motion"

import { EASE_OUT } from "@/components/site/onboarding/onboard-motion"

function CourtGlyph() {
  return (
    <svg aria-hidden="true" className="block h-auto w-full" viewBox="0 0 80 52">
      <rect className="fill-primary" height="52" rx="5" width="80" />
      <g
        className="stroke-primary-foreground"
        fill="none"
        opacity="0.92"
        strokeWidth="1.6"
      >
        <rect height="42" width="70" x="5" y="5" />
        <path d="M40 5v42M22 5v42M58 5v42M22 26h36" />
      </g>
    </svg>
  )
}

/** One tile per court; tiles pop in and out at the end as the count changes. */
function CourtTiles({ count }: { count: number }) {
  const reduce = useReducedMotion() ?? false
  return (
    <ul
      aria-hidden="true"
      className="grid grid-cols-[repeat(auto-fill,minmax(96px,1fr))] gap-2.5"
    >
      <AnimatePresence initial={false}>
        {Array.from({ length: count }, (_, index) => (
          <motion.li
            animate={{ opacity: 1, scale: 1, y: 0 }}
            className="grid gap-1.5 rounded-[14px] bg-muted p-2 pb-2.5"
            exit={
              reduce
                ? { opacity: 0, transition: { duration: 0.1 } }
                : { opacity: 0, scale: 0.6, transition: { duration: 0.28, ease: "easeIn" } }
            }
            initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.6, y: 10 }}
            key={index}
            transition={{ duration: reduce ? 0.1 : 0.55, ease: EASE_OUT }}
          >
            <CourtGlyph />
            <span className="text-center text-xs font-semibold">
              Court {index + 1}
            </span>
          </motion.li>
        ))}
      </AnimatePresence>
    </ul>
  )
}

export { CourtTiles }
