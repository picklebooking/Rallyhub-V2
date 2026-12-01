"use client"

import type { ReactNode } from "react"
import { AnimatePresence, motion, useReducedMotion } from "framer-motion"

import { cn } from "@workspace/ui/lib/utils"

import {
  collapseTransition,
  riseVariants,
} from "@/components/site/onboarding/onboard-motion"
import {
  headingId,
  STEP_COPY,
} from "@/components/site/onboarding/onboard-steps"
import { STEP_KEYS, type OnboardStepKey } from "@/lib/validations/onboard"

/** One staggered block inside a step panel; rises in after the panel arrives. */
function Rise({
  children,
  className,
}: {
  children: ReactNode
  className?: string
}) {
  const reduce = useReducedMotion() ?? false
  return (
    <motion.div className={className} variants={riseVariants(reduce)}>
      {children}
    </motion.div>
  )
}

/** Step counter, focusable heading and description shared by every step. */
function StepIntro({ step }: { step: OnboardStepKey }) {
  const copy = STEP_COPY[step]
  return (
    <div className="mb-7 flex flex-col">
      <Rise>
        <p className="mb-2 text-[12.5px] font-bold tracking-[0.08em] text-muted-foreground uppercase">
          Step {STEP_KEYS.indexOf(step) + 1} of {STEP_KEYS.length}
        </p>
      </Rise>
      <Rise>
        <h1
          className="font-heading text-[28px] leading-[1.1] font-extrabold tracking-[-0.5px] text-balance outline-none sm:text-[34px]"
          id={headingId(step)}
          tabIndex={-1}
        >
          {copy.title}
        </h1>
      </Rise>
      <Rise>
        <p className="mt-2.5 max-w-[52ch] text-[15px] leading-relaxed text-muted-foreground">
          {copy.description}
        </p>
      </Rise>
    </div>
  )
}

/** Form column plus an optional side rail that only shows on wide screens. */
function StepGrid({
  rail,
  children,
}: {
  rail?: ReactNode
  children: ReactNode
}) {
  return (
    <div
      className={cn(
        rail &&
          "min-[1100px]:grid min-[1100px]:grid-cols-[minmax(0,1fr)_260px] min-[1100px]:gap-8"
      )}
    >
      <div className="grid min-w-0 gap-5">{children}</div>
      {rail ? (
        <aside className="hidden min-[1100px]:block">
          <div className="sticky top-6 grid gap-3">{rail}</div>
        </aside>
      ) : null}
    </div>
  )
}

/** Height-and-fade reveal for optional sections. Content unmounts when closed. */
function Collapse({
  open,
  id,
  children,
  className,
}: {
  open: boolean
  id?: string
  children: ReactNode
  className?: string
}) {
  const reduce = useReducedMotion() ?? false
  return (
    <AnimatePresence initial={false}>
      {open ? (
        <motion.div
          animate={{ height: "auto", opacity: 1 }}
          // Negative margin + padding keeps focus rings inside the clip.
          className="-mx-1 overflow-hidden px-1"
          exit={{ height: 0, opacity: 0 }}
          id={id}
          initial={{ height: 0, opacity: 0 }}
          key="content"
          transition={collapseTransition(reduce)}
        >
          <div className={cn("pb-1", className)}>{children}</div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  )
}

export { Collapse, Rise, StepGrid, StepIntro }
