"use client"

import { cn } from "@workspace/ui/lib/utils"

import { MonthStepper } from "@/components/venue-admin/revenue/month-stepper"
import {
  ComingSoon,
  SectionBody,
  SectionCard,
  SegmentedControl,
} from "@/components/venue-admin/ui"

type Period = "daily" | "weekly" | "monthly"

const PERIOD_OPTIONS = [
  { value: "daily", label: "Daily", disabled: true },
  { value: "weekly", label: "Weekly", disabled: true },
  { value: "monthly", label: "Monthly" },
] as const satisfies readonly { value: Period; label: string; disabled?: boolean }[]

const BASIS_OPTIONS = [
  {
    value: "booking",
    title: "Booking date",
    hint: "When the booking was made.",
  },
  {
    value: "play",
    title: "Play date",
    hint: "When the court is scheduled for play.",
  },
] as const

function CardLabel({ children }: { children: string }): React.JSX.Element {
  return (
    <div className="mb-2.5 text-[13px] font-medium text-muted-foreground">
      {children}
    </div>
  )
}

/** Report period (Daily / Weekly / Monthly with a month stepper) and the revenue basis. */
function RevenuePeriodCards(): React.JSX.Element {
  return (
    <div className="grid items-start gap-5 md:grid-cols-2">
      <SectionCard aria-label="Report period">
        <SectionBody>
          <CardLabel>Report period</CardLabel>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <SegmentedControl
              label="Report period"
              onChange={() => undefined}
              options={PERIOD_OPTIONS}
              value="monthly"
            />
            <MonthStepper />
          </div>
        </SectionBody>
      </SectionCard>

      <SectionCard aria-label="Show revenue by">
        <SectionBody>
          <CardLabel>Show revenue by</CardLabel>
          <div className="grid grid-cols-2 gap-2.5">
            {BASIS_OPTIONS.map((option) => {
              const on = option.value === "booking"
              return (
                <ComingSoon block className="rounded-[10px]" key={option.value}>
                  <button
                    aria-disabled="true"
                    aria-pressed={on}
                    className={cn(
                      "flex w-full flex-col gap-0.5 rounded-[10px] border border-border bg-card p-3 text-left",
                      on && "border-primary shadow-[inset_0_0_0_1px_var(--primary)]"
                    )}
                    disabled
                    type="button"
                  >
                    <b className="font-semibold">{option.title}</b>
                    <small className="text-[12.5px] text-muted-foreground">
                      {option.hint}
                    </small>
                  </button>
                </ComingSoon>
              )
            })}
          </div>
        </SectionBody>
      </SectionCard>
    </div>
  )
}

export { RevenuePeriodCards }
