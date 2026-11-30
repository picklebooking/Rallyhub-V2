import {
  ComingSoonBadge,
  ProgressBar,
  SectionBody,
  SectionCard,
  SectionHeader,
} from "@/components/venue-admin/ui"

const ROWS = [0, 1, 2, 3, 4] as const

/** Peak-hours report layout. No booking-share analytics exist yet, so every row is empty. */
function PeakHoursCard(): React.JSX.Element {
  return (
    <SectionCard aria-labelledby="ph-h">
      <SectionHeader
        description="Share of bookings, last 28 days"
        id="ph-h"
        title="Peak hours"
        titleAddon={<ComingSoonBadge />}
      />
      <SectionBody className="flex flex-col gap-3">
        {ROWS.map((row) => (
          <div className="flex items-center gap-3" key={row}>
            <span className="w-[70px] text-[12.5px] text-muted-foreground tabular-nums">
              —
            </span>
            <ProgressBar
              className="flex-1"
              label="Not available yet"
              value={0}
            />
            <b className="w-[34px] text-right text-[12.5px] font-semibold text-muted-foreground tabular-nums">
              —
            </b>
          </div>
        ))}
        <p className="pt-1 text-[12.5px] text-muted-foreground">
          Peak and off-peak hours show here once booking reports are available.
        </p>
      </SectionBody>
    </SectionCard>
  )
}

export { PeakHoursCard }
