import { cn } from "@workspace/ui/lib/utils"

import {
  ListRow,
  SectionCard,
  SectionHeader,
} from "@/components/venue-admin/ui"

const ENTRIES: readonly { swatch: string; name: string; hint: string }[] = [
  { swatch: "bg-ok", name: "Confirmed", hint: "Paid reservations" },
  {
    swatch: "bg-warn-bar",
    name: "Payment submitted",
    hint: "Proof waiting for review",
  },
  { swatch: "bg-info", name: "Awaiting payment", hint: "Held, not yet paid" },
  {
    swatch: "bg-bad",
    name: "Unavailable",
    hint: "Blocked or under maintenance",
  },
  {
    swatch: "border border-dashed border-muted-foreground bg-surface-2",
    name: "Cancelled",
    hint: "Shown when “Show cancelled” is on",
  },
]

function CalendarLegend(): React.JSX.Element {
  return (
    <SectionCard aria-labelledby="legend-heading">
      <SectionHeader id="legend-heading" title="Legend" />
      {ENTRIES.map((entry) => (
        <ListRow
          key={entry.name}
          leading={
            <span
              aria-hidden="true"
              className={cn("size-2.5 shrink-0 rounded-[3px]", entry.swatch)}
            />
          }
          subtitle={entry.hint}
          title={entry.name}
        />
      ))}
    </SectionCard>
  )
}

export { CalendarLegend }
