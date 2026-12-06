"use client"
import { useEffect, useState } from "react"
import { cn } from "@workspace/ui/lib/utils"
import { holdCountdown } from "@/lib/booking/reservation-view"

/** Under this many seconds the ring and timer switch to the warning color. */
const WARNING_SECONDS = 120
const RADIUS = 54
const CIRCUMFERENCE = 2 * Math.PI * RADIUS

type HoldClock = ReturnType<typeof holdCountdown> & {
  /** 1 = full hold left, 0 = ended. */
  progress: number
  warning: boolean
  clock: string
}

/**
 * Ticks once a second until the hold ends. The response has no hold start, so
 * the ring measures against the time that was left when this page first saw it.
 */
function useHoldClock(holdExpiresAt: string | null): HoldClock {
  const [now, setNow] = useState(() => new Date().getTime())
  const [base, setBase] = useState(() => ({
    at: holdExpiresAt,
    total: holdCountdown(holdExpiresAt, now).remainingSeconds,
  }))
  if (base.at !== holdExpiresAt)
    setBase({
      at: holdExpiresAt,
      total: holdCountdown(holdExpiresAt, now).remainingSeconds,
    })
  useEffect(() => {
    const end = holdExpiresAt ? Date.parse(holdExpiresAt) : 0
    if (!Number.isFinite(end) || end <= Date.now()) return
    const interval = window.setInterval(() => {
      const current = Date.now()
      setNow(current)
      if (current >= end) window.clearInterval(interval)
    }, 1000)
    return () => window.clearInterval(interval)
  }, [holdExpiresAt])
  const countdown = holdCountdown(holdExpiresAt, now)
  const { remainingSeconds } = countdown
  return {
    ...countdown,
    progress: base.total > 0 ? Math.min(1, remainingSeconds / base.total) : 0,
    warning: remainingSeconds > 0 && remainingSeconds <= WARNING_SECONDS,
    clock: `${Math.floor(remainingSeconds / 60)}:${String(remainingSeconds % 60).padStart(2, "0")}`,
  }
}

/** Circular hold timer: a card-colored dial so the warning red keeps its contrast on the blue hero. */
function HoldRing({ clock }: { clock: HoldClock }) {
  return (
    <div className="relative grid size-32 shrink-0 place-items-center rounded-full bg-card text-card-foreground">
      <svg
        aria-hidden="true"
        className="absolute inset-0 size-full -rotate-90"
        viewBox="0 0 128 128"
      >
        <circle
          className="fill-none stroke-muted"
          cx="64"
          cy="64"
          r={RADIUS}
          strokeWidth="8"
        />
        <circle
          className={cn(
            "fill-none transition-[stroke-dashoffset,stroke] duration-1000 ease-linear motion-reduce:transition-none",
            clock.warning ? "stroke-destructive" : "stroke-primary"
          )}
          cx="64"
          cy="64"
          r={RADIUS}
          strokeDasharray={CIRCUMFERENCE}
          strokeDashoffset={CIRCUMFERENCE * (1 - clock.progress)}
          strokeLinecap="round"
          strokeWidth="8"
        />
      </svg>
      <div className="relative flex flex-col items-center">
        <span
          aria-label={
            clock.ended
              ? "Hold ended"
              : `${Math.floor(clock.remainingSeconds / 60)} minutes ${clock.remainingSeconds % 60} seconds left`
          }
          className={cn(
            "font-heading text-[26px] leading-none font-semibold tabular-nums",
            clock.warning && "text-destructive"
          )}
          role="timer"
        >
          {clock.clock}
        </span>
        <span className="mt-1 text-[11px] font-semibold tracking-[0.08em] text-muted-foreground uppercase">
          {clock.ended ? "Ended" : "Left"}
        </span>
      </div>
      <span aria-live="polite" className="sr-only">
        {clock.warning ? "Less than 2 minutes left on your hold." : ""}
      </span>
    </div>
  )
}

export { HoldRing, useHoldClock }
export type { HoldClock }
