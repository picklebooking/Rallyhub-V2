"use client"

import type { ReactNode } from "react"
import { CheckIcon } from "lucide-react"
import {
  AnimatePresence,
  motion,
  useReducedMotion,
  type Variants,
} from "framer-motion"

import { cn } from "@workspace/ui/lib/utils"

type BookingStepId = "time" | "addons" | "review" | "payment"
/** `done` = every step finished (a confirmed or awaiting-verification booking). */
type BookingStepperCurrent = BookingStepId | "done"
type BookingStepDef = { id: BookingStepId; label: string }

const STEP_DEFS: Record<BookingStepId, BookingStepDef> = {
  time: { id: "time", label: "Date & time" },
  addons: { id: "addons", label: "Add-ons" },
  review: { id: "review", label: "Review" },
  payment: { id: "payment", label: "Payment" },
}

/** Add-ons only exist when the venue rents equipment or the booking can open Open Play. */
function bookingSteps(hasAddons: boolean): BookingStepDef[] {
  return [
    STEP_DEFS.time,
    ...(hasAddons ? [STEP_DEFS.addons] : []),
    STEP_DEFS.review,
    STEP_DEFS.payment,
  ]
}

const EASE = [0.22, 1, 0.36, 1] as const

type BookingStepperProps = {
  steps: BookingStepDef[]
  current: BookingStepperCurrent
  /** Present only where going back is allowed; finished steps become buttons. */
  onStepChange?: (id: BookingStepId) => void
  className?: string
}

/** Animated progress stepper shared by the venue booking flow and the payment page. */
function BookingStepper({ steps, current, onStepChange, className }: BookingStepperProps) {
  const reduce = useReducedMotion()
  const index = current === "done" ? steps.length : steps.findIndex((s) => s.id === current)
  const lastIndex = Math.max(steps.length - 1, 1)
  const progress = Math.min(Math.max(index, 0), lastIndex) / lastIndex
  const inset = `${50 / steps.length}%`
  return (
    <nav aria-label="Booking progress" className={cn("relative", className)}>
      <div
        aria-hidden="true"
        className="absolute top-[21px] h-[3px] rounded-full bg-border"
        style={{ left: inset, right: inset }}
      />
      <motion.div
        animate={{ scaleX: progress }}
        aria-hidden="true"
        className="absolute top-[21px] h-[3px] origin-left rounded-full bg-ball"
        initial={false}
        style={{ left: inset, right: inset }}
        transition={reduce ? { duration: 0 } : { duration: 0.7, ease: EASE }}
      />
      <ol
        className="relative grid"
        style={{ gridTemplateColumns: `repeat(${steps.length}, minmax(0, 1fr))` }}
      >
        {steps.map((step, i) => {
          const done = i < index
          const active = i === index
          const canGoBack = done && !!onStepChange
          const node = (
            <motion.span
              animate={{ scale: active ? 1.1 : 1 }}
              className={cn(
                "relative z-10 flex size-11 items-center justify-center rounded-full border font-heading text-[15px] font-semibold transition-colors duration-500",
                done && "border-ball bg-ball text-ball-foreground",
                active && "border-primary bg-primary text-primary-foreground",
                !done && !active && "border-border bg-card text-muted-foreground"
              )}
              initial={false}
              transition={reduce ? { duration: 0 } : { type: "spring", stiffness: 380, damping: 22 }}
            >
              {active && !reduce ? (
                <motion.span
                  animate={{ scale: [1, 1.7], opacity: [0.5, 0] }}
                  aria-hidden="true"
                  className="absolute inset-0 rounded-full bg-primary"
                  transition={{ duration: 1.8, ease: "easeOut", repeat: Infinity }}
                />
              ) : null}
              <AnimatePresence initial={false} mode="wait">
                {done ? (
                  <motion.span
                    animate={{ scale: 1, opacity: 1 }}
                    className="relative"
                    exit={{ scale: 0.4, opacity: 0 }}
                    initial={{ scale: 0.4, opacity: 0 }}
                    key="check"
                    transition={{ type: "spring", stiffness: 500, damping: 20 }}
                  >
                    <CheckIcon aria-hidden="true" className="size-5" strokeWidth={2.6} />
                  </motion.span>
                ) : (
                  <motion.span className="relative" key="num">
                    {i + 1}
                  </motion.span>
                )}
              </AnimatePresence>
            </motion.span>
          )
          return (
            <li className="flex flex-col items-center gap-2 text-center" key={step.id}>
              {canGoBack ? (
                <button
                  aria-label={`${step.label}, completed. Go back`}
                  className="rounded-full outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
                  onClick={() => onStepChange(step.id)}
                  type="button"
                >
                  {node}
                </button>
              ) : (
                <span aria-current={active ? "step" : undefined}>{node}</span>
              )}
              <span
                className={cn(
                  "font-heading text-sm font-semibold transition-colors duration-500",
                  done || active ? "text-foreground" : "text-muted-foreground"
                )}
              >
                {step.label}
              </span>
            </li>
          )
        })}
      </ol>
    </nav>
  )
}

type BookingStepPanelProps = {
  /** Changes when the step changes; drives the exit and enter animation. */
  stepKey: string
  /** 1 = moving forward, -1 = moving back. */
  direction: 1 | -1
  children: ReactNode
  className?: string
}

const PANEL_VARIANTS: Variants = {
  enter: (d: 1 | -1) => ({ opacity: 0, x: d * 36, filter: "blur(6px)" }),
  center: { opacity: 1, x: 0, filter: "blur(0px)" },
  exit: (d: 1 | -1) => ({ opacity: 0, x: d * -28, filter: "blur(4px)" }),
}

/** Slides and blurs a step in from the side it was navigated from. */
function BookingStepPanel({ stepKey, direction, children, className }: BookingStepPanelProps) {
  const reduce = useReducedMotion()
  if (reduce) return <div className={className}>{children}</div>
  return (
    <AnimatePresence custom={direction} initial={false} mode="wait">
      <motion.div
        animate="center"
        className={className}
        custom={direction}
        exit="exit"
        initial="enter"
        key={stepKey}
        transition={{ duration: 0.45, ease: EASE }}
        variants={PANEL_VARIANTS}
      >
        {children}
      </motion.div>
    </AnimatePresence>
  )
}

export { BookingStepper, BookingStepPanel, bookingSteps }
export type { BookingStepDef, BookingStepId, BookingStepperCurrent }
