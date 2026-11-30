"use client"

import { motion, useReducedMotion } from "framer-motion"

import { Button } from "@workspace/ui/components/button"
import { cn } from "@workspace/ui/lib/utils"

import { EASE_OUT } from "@/components/site/onboarding/onboard-motion"
import { STEP_COPY } from "@/components/site/onboarding/onboard-steps"
import { STEP_KEYS } from "@/lib/validations/onboard"

const LAST = STEP_KEYS.length - 1

function CheckMark({ reduce }: { reduce: boolean }) {
  return (
    <motion.svg
      animate={{ scale: reduce ? 1 : [0.3, 1.25, 1], opacity: 1 }}
      aria-hidden="true"
      className="size-[18px]"
      fill="none"
      initial={{ scale: 0.3, opacity: 0 }}
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={3.2}
      transition={{ duration: reduce ? 0.15 : 0.5, ease: EASE_OUT }}
      viewBox="0 0 24 24"
    >
      <path d="M5 12.5l4.5 4.5L19 7.5" />
    </motion.svg>
  )
}

/**
 * Five-dot progress. Every step the owner has already reached is a button, so
 * after jumping back to fix something they can return straight to Review.
 * Steps not reached yet are plain text.
 */
function OnboardStepper({
  current,
  reached,
  finished,
  onSelect,
}: {
  current: number
  /** Furthest step index the owner has reached so far. */
  reached: number
  finished: boolean
  onSelect: (index: number) => void
}) {
  const reduce = useReducedMotion() ?? false
  const progress = finished ? 1 : reached / LAST

  return (
    <nav aria-label="Setup progress" className="relative">
      <div
        aria-hidden="true"
        className="absolute top-[19.5px] right-[10%] left-[10%] h-[3px] rounded-full bg-input min-[461px]:top-[21.5px]"
      >
        <motion.div
          animate={{ scaleX: progress }}
          className="h-full origin-left rounded-full bg-primary"
          initial={false}
          transition={{ duration: reduce ? 0 : 0.7, ease: EASE_OUT }}
        />
      </div>
      <ol className="relative grid grid-cols-5">
        {STEP_KEYS.map((key, index) => {
          const isCurrent = !finished && index === current
          const done = finished || (index < reached && !isCurrent)
          const canVisit = !finished && !isCurrent && index <= reached
          const label = STEP_COPY[key].label
          const dot = (
            <motion.span
              animate={{ scale: isCurrent && !reduce ? 1.12 : 1 }}
              className={cn(
                "grid size-[34px] place-items-center rounded-full border-2 text-sm font-bold transition-[background-color,border-color,color,box-shadow] duration-300 min-[461px]:size-[38px]",
                done
                  ? "border-primary bg-primary text-primary-foreground"
                  : isCurrent
                    ? "border-primary bg-card text-primary ring-[6px] ring-ring/20"
                    : "border-input bg-card text-muted-foreground"
              )}
              initial={false}
              transition={{ duration: 0.5, ease: EASE_OUT }}
            >
              {done ? <CheckMark reduce={reduce} /> : index + 1}
            </motion.span>
          )
          const text = (
            <span
              className={cn(
                "text-[10.5px] font-semibold transition-colors min-[461px]:text-xs",
                done || isCurrent ? "text-foreground" : "text-muted-foreground"
              )}
            >
              {label}
            </span>
          )

          return (
            <li
              aria-current={isCurrent ? "step" : undefined}
              className="flex justify-center"
              key={key}
            >
              {canVisit ? (
                <Button
                  aria-label={
                    done
                      ? `${label}, completed. Go to this step`
                      : `Go to ${label}`
                  }
                  className="group/step h-auto flex-col gap-2 rounded-2xl p-1 shadow-none hover:bg-transparent active:not-aria-[haspopup]:translate-y-0 dark:hover:bg-transparent"
                  onClick={() => onSelect(index)}
                  type="button"
                  variant="ghost"
                >
                  {dot}
                  {text}
                </Button>
              ) : (
                <div className="flex flex-col items-center gap-2 p-1">
                  {dot}
                  {text}
                  {done ? <span className="sr-only">(completed)</span> : null}
                </div>
              )}
            </li>
          )
        })}
      </ol>
    </nav>
  )
}

export { OnboardStepper }
