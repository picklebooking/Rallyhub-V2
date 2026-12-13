"use client"

import { useMemo } from "react"
import { XIcon } from "lucide-react"
import { AnimatePresence, motion } from "framer-motion"

import { Button } from "@workspace/ui/components/button"
import { cn } from "@workspace/ui/lib/utils"

import { formatPrice, sumPrices } from "@/lib/booking/money"
import {
  buildSummaryLines,
  type SummaryLine,
} from "@/lib/booking/summary-lines"

import type { BookingContext } from "./types"

const EASE = [0.22, 1, 0.36, 1] as const
const LINE_MOTION = {
  initial: { opacity: 0, y: 8, scale: 0.98 },
  animate: { opacity: 1, y: 0, scale: 1 },
  exit: { opacity: 0, scale: 0.96 },
  transition: { duration: 0.3, ease: EASE },
} as const

type RentalLine = { id: string; name: string; quantity: number; price: string }

function hoursLabel(hours: number): string {
  return `${hours} ${hours === 1 ? "hour" : "hours"}`
}

/** "Your booking" card: fills in as hours and add-ons are picked. Display only; the server prices the booking. */
function LiveSummary({
  ctx,
  canRemove,
  actions,
  className,
}: {
  ctx: BookingContext
  /** Court lines get a remove button (Date & time step only). */
  canRemove: boolean
  /** The step's buttons, shown once something is picked. */
  actions?: React.ReactNode
  className?: string
}) {
  const { selection, equipment, flow, venue } = ctx
  const lines = useMemo(
    () =>
      buildSummaryLines(selection.selected, selection.courts, venue.timezone),
    [selection.selected, selection.courts, venue.timezone]
  )
  const rentals = useMemo<RentalLine[]>(
    () =>
      equipment.catalog
        .filter((item) => (equipment.cart[item.id] ?? 0) > 0)
        .map((item) => {
          const quantity = equipment.cart[item.id] ?? 0
          return {
            id: item.id,
            name: item.name,
            quantity,
            price: sumPrices(
              Array.from({ length: quantity }, () => item.price)
            ),
          }
        }),
    [equipment.catalog, equipment.cart]
  )
  const showOpenPlay = flow.openPlay && flow.allowOpenPlay
  const empty = lines.length === 0
  const removeLine = (line: SummaryLine) =>
    selection.setSelection((cells) =>
      cells.filter((cell) => cell.courtId !== line.courtId)
    )

  return (
    <section
      aria-labelledby="live-summary-title"
      className={cn(
        "grid gap-4 rounded-[28px] border border-border bg-card p-5 sm:p-6",
        className
      )}
    >
      <div className="flex items-baseline justify-between gap-3">
        <div className="min-w-0">
          <h2
            className="font-heading text-lg font-semibold"
            id="live-summary-title"
          >
            Your booking
          </h2>
          <p className="text-sm text-muted-foreground">
            {selection.day.longLabel}
          </p>
        </div>
        {ctx.count > 0 ? (
          <span className="shrink-0 text-sm text-muted-foreground">
            {hoursLabel(ctx.count)}
          </span>
        ) : null}
      </div>

      <div className="grid gap-2.5">
        <AnimatePresence initial={false} mode="popLayout">
          {empty ? (
            <motion.p
              key="empty"
              {...LINE_MOTION}
              className="rounded-2xl border-[1.5px] border-dashed border-border px-4 py-7 text-center text-sm text-muted-foreground"
              layout
            >
              Pick an hour to see your total build up here.
            </motion.p>
          ) : null}
          {lines.map((line) => (
            <motion.div
              key={line.courtId}
              {...LINE_MOTION}
              className="flex items-start gap-3 rounded-2xl bg-muted py-3 pr-1.5 pl-4"
              layout
            >
              <div className="min-w-0 flex-1 py-0.5">
                <p className="text-[15px] font-medium">{line.courtName}</p>
                <p className="mt-0.5 text-[13px] text-muted-foreground">
                  {line.ranges} · {hoursLabel(line.hours)}
                </p>
                <p className="mt-1.5 text-sm font-medium tabular-nums">
                  {line.price === null ? "—" : formatPrice(line.price)}
                </p>
              </div>
              {canRemove ? (
                <Button
                  aria-label={`Remove ${line.courtName}, ${line.ranges}`}
                  className="size-11 shrink-0 rounded-full"
                  onClick={() => removeLine(line)}
                  size="icon"
                  type="button"
                  variant="ghost"
                >
                  <XIcon aria-hidden="true" />
                </Button>
              ) : null}
            </motion.div>
          ))}
          {rentals.map((rental) => (
            <motion.div
              key={`rental-${rental.id}`}
              {...LINE_MOTION}
              className="flex justify-between gap-3 px-1 text-sm"
              layout
            >
              <span className="min-w-0 truncate">
                {rental.name} × {rental.quantity}
              </span>
              <span className="font-medium tabular-nums">
                {formatPrice(rental.price)}
              </span>
            </motion.div>
          ))}
          {showOpenPlay ? (
            <motion.div
              key="open-play"
              {...LINE_MOTION}
              className="flex justify-between gap-3 px-1 text-sm"
              layout
            >
              <span>Open Play</span>
              <span className="text-muted-foreground">Public</span>
            </motion.div>
          ) : null}
        </AnimatePresence>
      </div>

      {empty ? null : (
        <>
          <motion.div
            className="flex items-baseline justify-between border-t border-dashed border-border pt-4"
            layout="position"
          >
            <span className="text-sm text-muted-foreground">Total</span>
            <span className="relative overflow-hidden font-heading text-[28px] leading-9 font-semibold tabular-nums">
              <AnimatePresence initial={false} mode="popLayout">
                <motion.span
                  animate={{ y: 0, opacity: 1 }}
                  className="block"
                  exit={{ y: -16, opacity: 0 }}
                  initial={{ y: 16, opacity: 0 }}
                  key={ctx.total ?? "none"}
                  transition={{ duration: 0.3, ease: EASE }}
                >
                  {ctx.total ?? "…"}
                </motion.span>
              </AnimatePresence>
            </span>
          </motion.div>
          {actions}
        </>
      )}
    </section>
  )
}

export { LiveSummary }
