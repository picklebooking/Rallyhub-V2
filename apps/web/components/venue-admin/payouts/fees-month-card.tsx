"use client"

import { CircleCheckBig, Clock, CreditCard, Wallet } from "lucide-react"

import {
  MonthStepperButtons,
  useCurrentMonthLabel,
} from "@/components/venue-admin/revenue/month-stepper"
import {
  ComingSoon,
  SectionBody,
  SectionCard,
  SectionHeader,
  StatCard,
  StatGrid,
} from "@/components/venue-admin/ui"

/** This month's platform fees. No fee backend yet, so every figure is "—". */
function FeesMonthCard(): React.JSX.Element {
  const month = useCurrentMonthLabel()
  return (
    <SectionCard aria-labelledby="fees-month-title">
      <SectionHeader
        actions={<MonthStepperButtons />}
        description="Platform fees for the month and what is still owed."
        id="fees-month-title"
        title={month}
      />
      <SectionBody>
        <ComingSoon block className="rounded-xl">
          <div className="w-full">
            <StatGrid label="Platform fees this month">
              <StatCard
                footnote="—"
                icon={<CreditCard />}
                label="Court fees"
                tone="primary"
                value="—"
              />
              <StatCard
                footnote="—"
                icon={<CircleCheckBig />}
                label="Paid"
                tone="ok"
                value="—"
              />
              <StatCard
                footnote="—"
                icon={<Clock />}
                label="Awaiting confirmation"
                tone="warn"
                value="—"
              />
              <StatCard
                footnote="—"
                icon={<Wallet />}
                label="Amount owed"
                tone="bad"
                value="—"
              />
            </StatGrid>
          </div>
        </ComingSoon>
      </SectionBody>
    </SectionCard>
  )
}

export { FeesMonthCard }
