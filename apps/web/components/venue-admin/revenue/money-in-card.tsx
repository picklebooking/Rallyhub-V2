"use client"

import { Download } from "lucide-react"

import { Button } from "@workspace/ui/components/button"

import { BTN_SM_OUTLINE } from "@/components/venue-admin/payments/button-styles"
import {
  ComingSoon,
  SectionBody,
  SectionCard,
  SectionHeader,
} from "@/components/venue-admin/ui"

const SPLIT = ["Online payments", "Cash and manual"] as const

/** Online vs cash split plus the manual collections report. Values are "—" until revenue is backed. */
function MoneyInCard(): React.JSX.Element {
  return (
    <SectionCard aria-labelledby="money-in-title">
      <SectionHeader
        description="Earned in this period"
        id="money-in-title"
        title="Money in"
      />
      <SectionBody>
        <dl className="flex flex-col gap-2.5">
          {SPLIT.map((label) => (
            <div className="flex justify-between gap-3" key={label}>
              <dt className="text-muted-foreground">{label}</dt>
              <dd className="font-semibold tabular-nums">—</dd>
            </div>
          ))}
        </dl>
        <div className="mt-4 rounded-[10px] border border-border bg-surface-2 p-3 text-[13px]">
          <b className="mb-0.5 block text-[11px] font-semibold tracking-[0.08em] text-subtle uppercase">
            Manual collections
          </b>
          <p className="text-muted-foreground">
            Grouped by the day cash was actually collected.
          </p>
          <ComingSoon className="mt-2.5">
            <Button
              aria-disabled="true"
              className={BTN_SM_OUTLINE}
              disabled
              type="button"
              variant="outline"
            >
              <Download className="size-3.5" />
              Export CSV
            </Button>
          </ComingSoon>
        </div>
      </SectionBody>
    </SectionCard>
  )
}

export { MoneyInCard }
