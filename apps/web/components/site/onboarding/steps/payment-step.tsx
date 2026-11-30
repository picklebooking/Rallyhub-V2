"use client"

import { motion, useReducedMotion } from "framer-motion"
import {
  RiBankCardLine,
  RiQrCodeLine,
  type RemixiconComponentType,
} from "@remixicon/react"
import { Controller, useFormContext } from "react-hook-form"
import type { VenuePaymentMode } from "@workspace/shared"

import { Badge } from "@workspace/ui/components/badge"
import {
  RadioGroup,
  RadioGroupItem,
} from "@workspace/ui/components/radio-group"
import { cn } from "@workspace/ui/lib/utils"

import { EASE_OUT } from "@/components/site/onboarding/onboard-motion"
import { QrPicker } from "@/components/site/onboarding/qr-picker"
import { Collapse, Rise, StepIntro } from "@/components/site/onboarding/step-parts"
import {
  PAYMONGO_AVAILABLE,
  type OnboardValues,
} from "@/lib/validations/onboard"

type PaymentOption = {
  value: VenuePaymentMode
  title: string
  description: string
  icon: RemixiconComponentType
  available: boolean
}

const PAYMENT_OPTIONS: PaymentOption[] = [
  {
    value: "MANUAL_QR",
    title: "Manual QR",
    description:
      "Upload your own payment QR. Players scan it to pay, then upload their proof of payment for you to confirm.",
    icon: RiQrCodeLine,
    available: true,
  },
  {
    value: "PAYMONGO",
    title: "PayMongo",
    description:
      "Players pay with GCash, Maya and QR Ph. You create your own PayMongo account and add your API keys later in venue settings.",
    icon: RiBankCardLine,
    available: PAYMONGO_AVAILABLE,
  },
]

function PaymentStep() {
  const reduce = useReducedMotion() ?? false
  const form = useFormContext<OnboardValues>()

  return (
    <>
      <StepIntro step="payment" />
      <Controller
        control={form.control}
        name="payment.mode"
        render={({ field }) => (
          <RadioGroup
            aria-label="Payment method"
            className="gap-2.5"
            onValueChange={(value) => field.onChange(value)}
            value={field.value}
          >
            {PAYMENT_OPTIONS.map((option) => {
              const selected = field.value === option.value
              const id = `onboard-payment-${option.value.toLowerCase()}`
              const Icon = option.icon
              return (
                <Rise key={option.value}>
                  <div
                    className={cn(
                      "relative rounded-[18px] border border-input bg-card",
                      !option.available && "opacity-60"
                    )}
                  >
                    {selected ? (
                      // Slides between cards when the choice changes.
                      <motion.span
                        aria-hidden="true"
                        className="pointer-events-none absolute -inset-px rounded-[18px] border-2 border-primary"
                        layoutId="onboard-payment-choice"
                        transition={{
                          duration: reduce ? 0 : 0.45,
                          ease: EASE_OUT,
                        }}
                      />
                    ) : null}
                    <label
                      className={cn(
                        "flex items-start gap-3 p-4",
                        option.available
                          ? "cursor-pointer"
                          : "cursor-not-allowed"
                      )}
                      htmlFor={id}
                    >
                      <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-secondary text-secondary-foreground">
                        <Icon aria-hidden className="size-5" />
                      </span>
                      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                        <span className="flex flex-wrap items-center gap-2 text-[15px] font-semibold">
                          {option.title}
                          {option.available ? null : (
                            <Badge variant="secondary">Coming soon</Badge>
                          )}
                        </span>
                        <span className="text-sm leading-snug text-muted-foreground">
                          {option.description}
                        </span>
                      </span>
                      <RadioGroupItem
                        aria-disabled={option.available ? undefined : true}
                        className="mt-1"
                        disabled={!option.available}
                        id={id}
                        ref={selected ? field.ref : undefined}
                        value={option.value}
                      />
                    </label>
                    {option.value === "MANUAL_QR" ? (
                      <Collapse className="px-4 pb-4" open={selected}>
                        <QrPicker />
                      </Collapse>
                    ) : null}
                  </div>
                </Rise>
              )
            })}
          </RadioGroup>
        )}
      />
    </>
  )
}

export { PaymentStep }
