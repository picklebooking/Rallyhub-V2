import {
  ComingSoon,
  SectionBody,
  SectionCard,
  SectionHeader,
} from "@/components/venue-admin/ui"

const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"] as const
/** 8 AM to 9 PM starts; one column per hour. */
const HOURS = Array.from({ length: 14 }, (_, i) => i + 8)
const AXIS_HOURS = HOURS.filter((hour) => hour % 2 === 0)

const GRID =
  "grid grid-cols-[30px_repeat(14,minmax(0,1fr))] gap-[2px] sm:grid-cols-[34px_repeat(14,minmax(0,1fr))] sm:gap-[3px]"

function hourLabel(hour: number): string {
  const suffix = hour < 12 ? "AM" : "PM"
  const twelve = hour % 12 === 0 ? 12 : hour % 12
  return `${twelve} ${suffix}`
}

function LegendSwatch({ className }: { className: string }): React.JSX.Element {
  return (
    <span
      aria-hidden="true"
      className={`size-2.5 rounded-[3px] border border-border ${className}`}
    />
  )
}

/**
 * Day-by-hour booking heatmap. No booking-share analytics exist yet, so every
 * cell sits at zero intensity and the whole card is marked coming soon.
 */
function PeakHoursCard(): React.JSX.Element {
  return (
    <ComingSoon block>
      <SectionCard aria-labelledby="ph-h" className="w-full">
        <SectionHeader
          actions={
            <div className="flex items-center gap-1.5 text-[12.5px] text-muted-foreground">
              Fewer
              <LegendSwatch className="bg-tray" />
              <LegendSwatch className="bg-primary-soft" />
              <LegendSwatch className="bg-primary" />
              More
            </div>
          }
          description="Share of bookings by day and hour, last 28 days"
          id="ph-h"
          title="Peak hours"
        />
        <SectionBody>
          <div
            aria-label="Bookings by day and hour, not available yet"
            className={`${GRID} text-[11.5px] text-muted-foreground`}
            role="img"
          >
            {DAYS.map((day) => (
              <div className="contents" key={day}>
                <span className="self-center">{day}</span>
                {HOURS.map((hour) => (
                  <i
                    className="aspect-[1.5] rounded-[4px] border border-border bg-tray"
                    key={hour}
                  />
                ))}
              </div>
            ))}
          </div>
          <div
            aria-hidden="true"
            className="mt-1.5 grid grid-cols-[30px_repeat(7,minmax(0,1fr))] text-[11px] text-muted-foreground sm:grid-cols-[34px_repeat(7,minmax(0,1fr))]"
          >
            <span />
            {AXIS_HOURS.map((hour) => (
              <span key={hour}>{hourLabel(hour)}</span>
            ))}
          </div>
          <p className="mt-3 text-[12.5px] text-muted-foreground">
            Peak and off-peak hours show here once booking reports are
            available.
          </p>
        </SectionBody>
      </SectionCard>
    </ComingSoon>
  )
}

export { PeakHoursCard }
