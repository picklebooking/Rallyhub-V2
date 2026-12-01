import {
  ComingSoon,
  SectionBody,
  SectionCard,
  SectionHeader,
} from "@/components/venue-admin/ui"

const DAYS = Array.from({ length: 28 }, (_, i) => i)

function Figure({ label }: { label: string }): React.JSX.Element {
  return (
    <div>
      <b className="font-heading text-[22px] font-semibold text-muted-foreground tabular-nums">
        —
      </b>
      <div className="text-[12.5px] text-muted-foreground">{label}</div>
    </div>
  )
}

/**
 * Public venue page traffic. There is no page-view tracking yet, so the
 * figures read "—" and the daily bars sit empty.
 */
function VenueVisitorsCard(): React.JSX.Element {
  return (
    <ComingSoon block>
      <SectionCard aria-labelledby="vv-h" className="w-full">
        <SectionHeader
          description="Last 28 days"
          id="vv-h"
          title="Venue page visitors"
        />
        <SectionBody>
          <div className="mb-3 flex gap-6">
            <Figure label="Total views" />
            <Figure label="Signed in" />
          </div>
          <div
            aria-label="Daily page views, not available yet"
            className="flex h-[120px] items-end gap-[3px] border-b border-border"
            role="img"
          >
            {DAYS.map((day) => (
              <span className="h-1 flex-1 rounded-t-[2px] bg-tray" key={day} />
            ))}
          </div>
          <div className="mt-2 flex items-center gap-4 text-[12.5px] text-muted-foreground">
            <span className="flex items-center gap-1.5">
              <span
                aria-hidden="true"
                className="size-2.5 rounded-[3px] bg-primary"
              />
              Signed in
            </span>
            <span className="flex items-center gap-1.5">
              <span
                aria-hidden="true"
                className="size-2.5 rounded-[3px] bg-info"
              />
              Anonymous
            </span>
          </div>
        </SectionBody>
      </SectionCard>
    </ComingSoon>
  )
}

export { VenueVisitorsCard }
