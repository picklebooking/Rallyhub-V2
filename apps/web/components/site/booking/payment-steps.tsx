"use client"
import { useState, type CSSProperties, type ReactNode } from "react"
import Image from "next/image"
import { CheckIcon, ClockIcon, CopyIcon, MapPinIcon } from "lucide-react"
import { AnimatePresence, motion, useReducedMotion } from "framer-motion"
import { toast } from "sonner"
import type { ReservationResponse } from "@workspace/shared"
import { Button } from "@workspace/ui/components/button"
import { cn } from "@workspace/ui/lib/utils"
import { formatPrice } from "@/lib/booking/money"
import {
  HOLD_ENDED_COPY,
  PAYMENT_STEPS,
  formatHoldUntil,
} from "@/lib/booking/reservation-view"
import { HoldRing, useHoldClock } from "./hold-countdown"
import { VenueContact } from "./reservation-status-banner"

function rise(delayMs: number): CSSProperties {
  return { "--rise-delay": `${delayMs}ms` } as CSSProperties
}

/** Blue hero: the exact amount and hold details on the left, the hold ring on the right. */
function PaymentHero({ reservation }: { reservation: ReservationResponse }) {
  const clock = useHoldClock(reservation.holdExpiresAt)
  const { timezone, name } = reservation.venue
  const until = reservation.holdExpiresAt
    ? formatHoldUntil(reservation.holdExpiresAt, timezone)
    : null
  return (
    <section
      aria-label="Amount and hold time"
      className="rh-rise relative isolate overflow-hidden rounded-[28px] bg-hero p-5 text-hero-foreground sm:p-6 md:p-8"
      style={rise(60)}
    >
      {/* Soft decorative rings, behind the content. */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 -right-16 -z-10 size-72 rounded-full border-[28px] border-hero-foreground/[0.06]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-4 -bottom-28 -z-10 size-64 rounded-full bg-hero-deep/60"
      />
      <div className="flex items-center justify-between gap-5 md:gap-10">
        <div className="flex min-w-0 flex-col gap-3">
          <span className="inline-flex w-fit items-center gap-2 rounded-full bg-hero-foreground/15 px-3 py-1 text-xs font-semibold tracking-[0.06em] uppercase">
            <span aria-hidden="true" className="size-1.5 rounded-full bg-ball" />
            Send exactly
          </span>
          <p className="font-heading text-[clamp(38px,9vw,56px)] leading-none font-semibold tabular-nums">
            {formatPrice(reservation.total)}
          </p>
          <p className="max-w-[40ch] text-sm leading-relaxed text-hero-muted">
            {clock.ended
              ? `${HOLD_ENDED_COPY}.`
              : "Tap “I’ve paid” before the timer ends to keep your slot."}
          </p>
        </div>
        <HoldRing clock={clock} />
      </div>
      <div className="mt-5 flex flex-wrap gap-2 border-t border-hero-foreground/15 pt-4 text-[13px]">
        <span className="inline-flex min-w-0 items-center gap-2 rounded-full bg-hero-deep/70 px-3 py-1.5 font-semibold">
          <MapPinIcon aria-hidden="true" className="size-3.5 shrink-0" />
          <span className="truncate">{name}</span>
        </span>
        {!clock.ended && until ? (
          <span className="inline-flex items-center gap-2 rounded-full bg-hero-deep/70 px-3 py-1.5 font-semibold">
            <ClockIcon aria-hidden="true" className="size-3.5 shrink-0" />
            Held until {until}
          </span>
        ) : null}
        <span className="inline-flex items-center rounded-full px-1 py-1.5 text-hero-muted">
          {timezone}
        </span>
      </div>
    </section>
  )
}

type StepState = "done" | "active" | "todo"

function ChecklistStep({
  number,
  text,
  state,
}: {
  number: number
  text: string
  state: StepState
}) {
  const reduce = useReducedMotion()
  return (
    <li
      aria-current={state === "active" ? "step" : undefined}
      className={cn(
        "flex min-h-14 items-center gap-3.5 rounded-2xl border bg-card px-4 py-3 transition-colors duration-300",
        state === "active" ? "border-primary" : "border-border"
      )}
    >
      <span
        className={cn(
          "relative flex size-8 shrink-0 items-center justify-center rounded-full font-heading text-sm font-semibold transition-colors duration-300",
          state === "done" && "bg-ball text-ball-foreground",
          state === "active" && "bg-primary text-primary-foreground",
          state === "todo" && "bg-muted text-muted-foreground"
        )}
      >
        <AnimatePresence initial={false} mode="wait">
          {state === "done" ? (
            <motion.span
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.4, opacity: 0 }}
              initial={reduce ? false : { scale: 0.4, opacity: 0 }}
              key="check"
              transition={
                reduce
                  ? { duration: 0 }
                  : { type: "spring", stiffness: 500, damping: 18 }
              }
            >
              <CheckIcon
                aria-hidden="true"
                className="size-4"
                strokeWidth={2.8}
              />
            </motion.span>
          ) : (
            <motion.span key="num">{number}</motion.span>
          )}
        </AnimatePresence>
      </span>
      <span
        className={cn(
          "text-[15px] font-medium",
          state === "todo" && "text-muted-foreground"
        )}
      >
        {text}
        {state === "done" ? <span className="sr-only"> (done)</span> : null}
      </span>
    </li>
  )
}

async function copyAmount(total: string) {
  try {
    await navigator.clipboard.writeText(total)
    toast.success("Amount copied")
  } catch {
    toast.error(
      `Couldn't copy. Enter ${formatPrice(total)} in your payment app.`
    )
  }
}

/**
 * Payment step body: the venue QR (with retry) and booking receipt on the
 * left, a checklist that follows the reservation's state and the proof and
 * paid actions (`children`) on the right.
 */
function PaymentSteps({
  reservation,
  onRefresh,
  refreshing,
  receipt,
  children,
}: {
  reservation: ReservationResponse
  onRefresh: () => Promise<unknown>
  refreshing: boolean
  receipt: ReactNode
  children: ReactNode
}) {
  const [failed, setFailed] = useState(false)
  async function retryQr() {
    await onRefresh()
    setFailed(false)
  }
  const qrShown = !!reservation.qrUrl && !failed
  const hasProof =
    !!reservation.proof.referenceNumber || reservation.proof.hasReceipt
  // Showing the QR is not paying: steps 1 and 2 finish together, once proof exists.
  const done = [hasProof, hasProof, false]
  const activeIndex = done.findIndex((value) => !value)
  return (
    <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)]">
      <div className="flex min-w-0 flex-col gap-6">
        <section
          aria-label="Payment QR"
          className="rh-rise flex flex-col items-center gap-4 rounded-[28px] border border-border bg-card p-5"
          style={rise(140)}
        >
          {qrShown ? (
            <div className="w-full max-w-72 rounded-2xl bg-hero-foreground p-3.5">
              <Image
                alt={`Payment QR for ${reservation.venue.name}`}
                className="aspect-square h-auto w-full rounded-lg object-contain"
                height={240}
                width={240}
                onError={() => setFailed(true)}
                src={reservation.qrUrl!}
                unoptimized
              />
            </div>
          ) : (
            <div className="flex min-h-60 w-full flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-border p-5 text-center">
              <p className="text-sm text-muted-foreground">
                QR image couldn&apos;t be loaded. Contact the venue for payment
                instructions.
              </p>
              <Button
                className="min-h-11 rounded-full"
                disabled={refreshing}
                isLoading={refreshing}
                loadingText="Loading QR…"
                onClick={() => void retryQr()}
                variant="outline"
              >
                Try QR again
              </Button>
            </div>
          )}
          <div className="flex w-full flex-col items-center gap-1 text-center">
            <span className="text-sm text-muted-foreground">
              Pay {reservation.venue.name}
            </span>
            <span className="font-heading text-2xl font-semibold tabular-nums">
              {formatPrice(reservation.total)}
            </span>
          </div>
          <Button
            className="min-h-11 w-full rounded-full"
            onClick={() => void copyAmount(reservation.total)}
            variant="outline"
          >
            <CopyIcon aria-hidden="true" data-icon="inline-start" />
            Copy amount
          </Button>
          <VenueContact venue={reservation.venue} />
        </section>
        <div className="rh-rise" style={rise(220)}>
          {receipt}
        </div>
      </div>
      <div className="flex min-w-0 flex-col gap-4">
        <ol
          aria-label="Payment steps"
          className="rh-rise flex flex-col gap-2.5"
          style={rise(180)}
        >
          {PAYMENT_STEPS.map((step, index) => (
            <ChecklistStep
              key={step}
              number={index + 1}
              state={
                done[index] ? "done" : index === activeIndex ? "active" : "todo"
              }
              text={step.replace(/^\d+\.\s*/, "")}
            />
          ))}
        </ol>
        <div className="rh-rise flex flex-col gap-4" style={rise(260)}>
          {children}
        </div>
      </div>
    </div>
  )
}

export { PaymentHero, PaymentSteps }
