"use client"

import { AnimatePresence, motion, useReducedMotion } from "framer-motion"
import { useFormContext, useWatch } from "react-hook-form"

import { collapseTransition } from "@/components/site/onboarding/onboard-motion"
import {
  formatPesoCents,
  fullDayCents,
  rateToCents,
} from "@/lib/onboarding/pricing"
import { hourLabel, type OnboardValues } from "@/lib/validations/onboard"

function Row({
  label,
  value,
  total = false,
}: {
  label: string
  value: string
  total?: boolean
}) {
  return (
    <div
      className={
        total
          ? "flex items-baseline justify-between gap-3 border-t border-dashed border-input pt-2.5 text-sm"
          : "flex items-baseline justify-between gap-3 text-sm"
      }
    >
      <span className="text-muted-foreground">{label}</span>
      <b className="font-heading text-[22px] font-extrabold tabular-nums">
        {value}
      </b>
    </div>
  )
}

/** Live price check from what the owner typed. Hidden until the standard rate is valid. */
function PricePreview() {
  const reduce = useReducedMotion() ?? false
  const form = useFormContext<OnboardValues>()
  const [courts, rates] = useWatch({
    control: form.control,
    name: ["courts", "rates"],
  })
  const hourlyCents = rateToCents(rates.hourlyRate)
  const eveningCents = rates.eveningEnabled
    ? rateToCents(rates.eveningRate)
    : null
  const eveningHour = Math.floor(rates.eveningStartsAtMinute / 60)
  const eveningInside =
    eveningHour > courts.opensAt && eveningHour < courts.closesAt

  return (
    <AnimatePresence initial={false}>
      {hourlyCents !== null ? (
        <motion.div
          animate={{ height: "auto", opacity: 1 }}
          className="overflow-hidden"
          exit={{ height: 0, opacity: 0 }}
          initial={{ height: 0, opacity: 0 }}
          transition={collapseTransition(reduce)}
        >
          <div
            aria-live="polite"
            className="grid gap-2.5 rounded-[18px] bg-secondary p-[18px]"
          >
            <Row
              label="One court, one standard hour"
              value={formatPesoCents(hourlyCents)}
            />
            {eveningCents !== null && eveningInside ? (
              <Row
                label={`One court, one hour from ${hourLabel(eveningHour)}`}
                value={formatPesoCents(eveningCents)}
              />
            ) : null}
            <Row
              label={`All ${courts.courtCount} ${courts.courtCount === 1 ? "court" : "courts"} booked, ${hourLabel(courts.opensAt)} to ${hourLabel(courts.closesAt)}`}
              total
              value={formatPesoCents(
                fullDayCents({
                  courtCount: courts.courtCount,
                  opensAt: courts.opensAt,
                  closesAt: courts.closesAt,
                  hourlyCents,
                  eveningCents: eveningInside ? eveningCents : null,
                  eveningStartsAtMinute: rates.eveningStartsAtMinute,
                })
              )}
            />
          </div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  )
}

export { PricePreview }
