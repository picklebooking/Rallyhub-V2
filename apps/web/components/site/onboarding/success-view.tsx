"use client"

import { motion, useReducedMotion } from "framer-motion"

import { Spinner } from "@workspace/ui/components/spinner"

import { EASE_OUT } from "@/components/site/onboarding/onboard-motion"
import { headingId } from "@/components/site/onboarding/onboard-steps"

/**
 * Shown while any chosen images upload and the dashboard loads. It never adds a
 * delay of its own: the redirect starts as soon as the work is done.
 */
function SuccessView({
  venueName,
  uploading,
}: {
  venueName: string
  /** What is uploading right now, or null once the dashboard is next. */
  uploading: string | null
}) {
  const reduce = useReducedMotion() ?? false
  return (
    <div
      className="grid justify-items-center gap-1.5 pt-4 pb-1.5 text-center"
      role="status"
    >
      <motion.div
        animate={{ scale: reduce ? 1 : [0.3, 1.12, 1], opacity: 1 }}
        className="mb-3.5 grid size-[92px] place-items-center rounded-full bg-primary text-primary-foreground"
        initial={{ scale: reduce ? 1 : 0.3, opacity: 0 }}
        transition={{ duration: reduce ? 0.15 : 0.7, ease: EASE_OUT }}
      >
        <svg
          aria-hidden="true"
          className="size-11"
          fill="none"
          stroke="currentColor"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={3}
          viewBox="0 0 24 24"
        >
          <motion.path
            animate={{ pathLength: 1 }}
            d="M5 12.5l4.5 4.5L19 7.5"
            initial={{ pathLength: reduce ? 1 : 0 }}
            transition={{ delay: 0.35, duration: 0.6, ease: EASE_OUT }}
          />
        </svg>
      </motion.div>
      <h1
        className="font-heading text-[28px] leading-[1.1] font-extrabold tracking-[-0.5px] text-balance outline-none sm:text-[34px]"
        id={headingId("done")}
        tabIndex={-1}
      >
        You&apos;re all set
      </h1>
      <p className="mx-auto max-w-[52ch] text-[15px] leading-relaxed text-muted-foreground">
        {venueName} is set up.
      </p>
      <p className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-muted-foreground">
        <Spinner />
        {uploading ?? "Opening your dashboard…"}
      </p>
    </div>
  )
}

export { SuccessView }
