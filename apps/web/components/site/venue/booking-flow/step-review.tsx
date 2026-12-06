"use client"

import { AnimatePresence, motion, useReducedMotion } from "framer-motion"
import type { Variants } from "framer-motion"

import { Checkbox } from "@workspace/ui/components/checkbox"
import { Label } from "@workspace/ui/components/label"

import { buildSummaryLines } from "@/lib/booking/summary-lines"
import { centavos, formatPrice } from "@/lib/booking/money"

import type { BookingStepProps } from "./types"

const listVariants: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.06, delayChildren: 0.05 } },
}

const rowVariants: Variants = {
  hidden: { opacity: 0, y: 8 },
  show: { opacity: 1, y: 0, transition: { duration: 0.3, ease: "easeOut" } },
}

type RentalLine = { id: string; name: string; quantity: number; price: string }

function lineTotal(price: string, quantity: number): string {
  const total = centavos(price) * BigInt(quantity)
  return `${total / 100n}.${String(total % 100n).padStart(2, "0")}`
}

function hoursLabel(hours: number): string {
  return `${hours} ${hours === 1 ? "hour" : "hours"}`
}

/** Review step body: a ticket-style summary of everything the player is about to reserve. */
function StepReview({
  ctx,
  waiverAccepted,
  onWaiverChange,
}: BookingStepProps & {
  waiverAccepted: boolean
  onWaiverChange: (accepted: boolean) => void
}): React.JSX.Element {
  const reduceMotion = useReducedMotion()
  const { venue, selection, equipment, flow, total } = ctx
  const courtLines = buildSummaryLines(
    selection.selected,
    selection.courts,
    venue.timezone
  )
  const rentals: RentalLine[] = equipment.catalog.flatMap((item) => {
    const quantity = equipment.cart[item.id] ?? 0
    return quantity > 0
      ? [{ id: item.id, name: item.name, quantity, price: item.price }]
      : []
  })
  const showOpenPlay = flow.openPlay && flow.allowOpenPlay

  return (
    <div className="grid gap-4" data-step="review">
      <article
        aria-label="Booking summary"
        className="overflow-hidden rounded-[28px] border border-border bg-card"
      >
        <header className="grid gap-1 px-6 pt-6 pb-4">
          <p className="text-xs font-semibold tracking-[0.08em] text-muted-foreground uppercase">
            {venue.name}
          </p>
          <p className="font-heading text-xl font-semibold">
            {selection.day.longLabel}
          </p>
          <p className="text-[13px] text-muted-foreground">
            Times shown in {venue.timezone}
          </p>
        </header>

        <motion.ul
          animate="show"
          className="grid divide-y divide-border border-t border-border px-6"
          initial={reduceMotion ? false : "hidden"}
          variants={listVariants}
        >
          {courtLines.map((line) => (
            <motion.li
              className="flex items-start justify-between gap-4 py-4"
              key={line.courtId}
              variants={rowVariants}
            >
              <div className="grid min-w-0 gap-0.5">
                <span className="text-[15px] font-semibold">
                  {line.courtName}
                </span>
                <span className="text-[13px] text-muted-foreground">
                  {line.ranges} · {hoursLabel(line.hours)}
                </span>
              </div>
              <span className="shrink-0 text-[15px] font-semibold tabular-nums">
                {line.price !== null ? formatPrice(line.price) : "—"}
              </span>
            </motion.li>
          ))}
          {rentals.map((rental) => (
            <motion.li
              className="flex items-start justify-between gap-4 py-4"
              key={rental.id}
              variants={rowVariants}
            >
              <div className="grid min-w-0 gap-0.5">
                <span className="text-[15px] font-semibold">
                  {rental.quantity} × {rental.name}
                </span>
                <span className="text-[13px] text-muted-foreground">
                  Rental · {formatPrice(rental.price)} each
                </span>
              </div>
              <span className="shrink-0 text-[15px] font-semibold tabular-nums">
                {formatPrice(lineTotal(rental.price, rental.quantity))}
              </span>
            </motion.li>
          ))}
          {showOpenPlay ? (
            <motion.li
              className="grid gap-0.5 py-4"
              key="open-play"
              variants={rowVariants}
            >
              <span className="text-[15px] font-semibold">Open Play on</span>
              <span className="text-[13px] text-muted-foreground">
                Your booking will be listed publicly.
              </span>
            </motion.li>
          ) : null}
        </motion.ul>

        {/* Perforation: dashed rule with notches punched to the page background. */}
        <div aria-hidden="true" className="relative h-6">
          <span className="absolute top-1/2 -left-3 size-6 -translate-y-1/2 rounded-full border border-border bg-background" />
          <span className="absolute top-1/2 right-6 left-6 border-t-2 border-dashed border-border" />
          <span className="absolute top-1/2 -right-3 size-6 -translate-y-1/2 rounded-full border border-border bg-background" />
        </div>

        <div className="flex items-end justify-between gap-4 bg-muted px-6 py-5">
          <div className="grid gap-0.5">
            <span className="text-sm font-semibold">Total to pay</span>
            {total === undefined ? (
              <span className="text-[13px] text-muted-foreground">
                Prices are confirmed when you reserve
              </span>
            ) : null}
          </div>
          <span
            aria-live="polite"
            className="relative font-heading text-[32px] leading-none font-bold tracking-[-0.02em] tabular-nums"
          >
            <AnimatePresence initial={false} mode="popLayout">
              <motion.span
                animate={{ opacity: 1, y: 0 }}
                className="inline-block"
                exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -8 }}
                initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 8 }}
                key={total ?? "none"}
                transition={{ duration: reduceMotion ? 0.12 : 0.22 }}
              >
                {total ?? "—"}
              </motion.span>
            </AnimatePresence>
          </span>
        </div>
      </article>

      {/* UI-only for now: the API stores no waiver text or acceptance yet. */}
      <div className="flex items-start gap-3.5 rounded-2xl border border-border bg-card p-4">
        <Checkbox
          checked={waiverAccepted}
          className="mt-0.5 size-[22px] rounded-md"
          id="booking-waiver"
          onCheckedChange={(checked) => onWaiverChange(checked === true)}
        />
        <Label
          className="block cursor-pointer text-sm leading-relaxed font-normal"
          htmlFor="booking-waiver"
        >
          <span className="font-semibold">I accept the venue waiver.</span>{" "}
          <span className="text-muted-foreground">
            I understand pickleball carries a risk of injury and I agree to the
            venue&apos;s rules and cancellation policy.
          </span>
        </Label>
      </div>

      <p className="px-1 text-[13px] text-muted-foreground">
        Your slot is held while you pay. You&apos;ll get the venue&apos;s
        payment QR on the next step.
      </p>
    </div>
  )
}

export { StepReview }
