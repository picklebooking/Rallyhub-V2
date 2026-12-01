import { cn } from "@workspace/ui/lib/utils"

import {
  ComingSoon,
  SectionBody,
  SectionCard,
  SectionHeader,
  StatusChip,
} from "@/components/venue-admin/ui"

type Strategy = {
  name: string
  summary: string
  example: string
  bestFor: string
  current?: boolean
}

// Today every rate applies on every day and court, which is the Standard strategy.
const STRATEGIES: readonly Strategy[] = [
  {
    name: "Standard",
    summary: "Same pricing daily",
    example: "₱400/hr all day",
    bestFor: "Best for most venues",
    current: true,
  },
  {
    name: "Per day",
    summary: "Different rates by day",
    example: "Mon–Fri ₱350 · Sat–Sun ₱500",
    bestFor: "Best for weekend peaks",
  },
  {
    name: "Per category",
    summary: "Different rates by court",
    example: "Indoor ₱500 · Outdoor ₱350",
    bestFor: "Best for mixed courts",
  },
]

function StrategyOption({ strategy }: { strategy: Strategy }): React.JSX.Element {
  return (
    <ComingSoon block className="[&>*]:w-full">
      <button
        aria-disabled="true"
        aria-pressed={strategy.current ?? false}
        className={cn(
          "flex flex-col items-start gap-1.5 rounded-xl border border-border bg-card p-4 text-left",
          strategy.current && "border-primary ring-1 ring-primary ring-inset"
        )}
        disabled
        type="button"
      >
        {strategy.current ? <StatusChip tone="ok">Current</StatusChip> : null}
        <b className="font-semibold">{strategy.name}</b>
        <span className="text-[12.5px] text-muted-foreground">
          {strategy.summary}
        </span>
        <span className="max-w-full rounded-md bg-tray px-2 py-[3px] text-xs">
          <span className="sr-only">For example: </span>
          {strategy.example}
        </span>
        <span className="text-[12.5px] text-muted-foreground">
          {strategy.bestFor}
        </span>
      </button>
    </ComingSoon>
  )
}

/** Strategy picker. Only Standard exists today, so switching is not backed yet. */
function PricingStrategyCard(): React.JSX.Element {
  return (
    <SectionCard aria-labelledby="strat-h">
      <SectionHeader
        description="How your hourly rates vary across days and courts."
        id="strat-h"
        title="Pricing strategy"
      />
      <SectionBody>
        <div
          aria-label="Pricing strategy"
          className="grid grid-cols-1 gap-3 min-[901px]:grid-cols-3"
          role="group"
        >
          {STRATEGIES.map((strategy) => (
            <StrategyOption key={strategy.name} strategy={strategy} />
          ))}
        </div>
      </SectionBody>
    </SectionCard>
  )
}

export { PricingStrategyCard }
