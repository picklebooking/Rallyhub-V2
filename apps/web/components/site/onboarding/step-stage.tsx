"use client"

import { useEffect, useRef, useState, type ReactNode } from "react"
import { AnimatePresence, motion, useReducedMotion } from "framer-motion"

import { EASE_OUT, panelVariants } from "@/components/site/onboarding/onboard-motion"

/** How long the card height eases after a step change; matches the panel entrance. */
const SWAP_MS = 650

/**
 * Swaps one step panel for the next in place. The card height eases to the
 * new panel during a swap; inside a step (collapses, court tiles) it tracks
 * the content frame by frame, since those parts animate themselves.
 */
function StepStage({
  stepKey,
  direction,
  children,
}: {
  stepKey: string
  direction: number
  children: ReactNode
}) {
  const reduce = useReducedMotion() ?? false
  const inner = useRef<HTMLDivElement>(null)
  const [height, setHeight] = useState<number | null>(null)
  const [lastKey, setLastKey] = useState(stepKey)
  const [swapping, setSwapping] = useState(false)

  if (lastKey !== stepKey) {
    setLastKey(stepKey)
    setSwapping(true)
  }

  useEffect(() => {
    if (!swapping) return
    const timer = window.setTimeout(() => setSwapping(false), SWAP_MS)
    return () => window.clearTimeout(timer)
  }, [swapping])

  useEffect(() => {
    const node = inner.current
    if (!node) return
    const observer = new ResizeObserver(() => setHeight(node.offsetHeight))
    observer.observe(node)
    return () => observer.disconnect()
  }, [])

  return (
    <motion.div
      animate={{ height: height ?? "auto" }}
      className="-m-1 overflow-hidden"
      initial={false}
      transition={
        swapping && !reduce
          ? { duration: 0.6, ease: EASE_OUT }
          : { duration: 0 }
      }
    >
      <div className="relative p-1" ref={inner}>
        <AnimatePresence custom={direction} initial={false} mode="popLayout">
          <motion.section
            animate="center"
            custom={direction}
            exit="exit"
            initial="enter"
            key={stepKey}
            variants={panelVariants(reduce)}
            className="w-full"
          >
            {children}
          </motion.section>
        </AnimatePresence>
      </div>
    </motion.div>
  )
}

export { StepStage }
