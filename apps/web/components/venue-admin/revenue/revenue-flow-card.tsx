import { cn } from "@workspace/ui/lib/utils"

import {
  ComingSoon,
  SectionBody,
  SectionCard,
  SectionHeader,
} from "@/components/venue-admin/ui"

type FlowFigureProps = {
  label: string
  caption: string
  tone?: "ok" | "bad"
}

/** One big figure. No revenue backend yet, so the value is always "—". */
function FlowFigure({ label, caption, tone }: FlowFigureProps): React.JSX.Element {
  return (
    <div>
      <div className="text-[13px] text-muted-foreground">{label}</div>
      <div
        className={cn(
          "font-heading text-[30px] leading-tight font-semibold tracking-[-0.02em] tabular-nums",
          tone === "ok" && "text-ok",
          tone === "bad" && "text-bad"
        )}
      >
        —
      </div>
      <div className="text-[13px] text-muted-foreground">{caption}</div>
    </div>
  )
}

function RevenueFlowCard(): React.JSX.Element {
  return (
    <ComingSoon block className="rounded-xl">
      <SectionCard aria-labelledby="revenue-flow-title" className="w-full">
        <SectionHeader
          description="Money in and money out, reconciled to your net earnings."
          id="revenue-flow-title"
          title="Revenue flow"
        />
        <SectionBody className="grid items-end gap-5 md:grid-cols-3">
          <FlowFigure
            caption="Money in minus platform fees"
            label="Net club revenue"
          />
          <FlowFigure caption="Collected and pending" label="Money in" tone="ok" />
          <FlowFigure caption="Platform fees" label="Money out" tone="bad" />
        </SectionBody>
      </SectionCard>
    </ComingSoon>
  )
}

export { RevenueFlowCard }
