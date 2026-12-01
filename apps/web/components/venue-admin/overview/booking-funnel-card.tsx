import {
  ComingSoon,
  ProgressBar,
  SectionBody,
  SectionCard,
  SectionHeader,
} from "@/components/venue-admin/ui"

const STEPS = [
  "Page views",
  "Opened a time slot",
  "Reached checkout",
  "Booked",
] as const

/**
 * Views-to-bookings funnel. No funnel tracking exists yet, so each step reads
 * "—" with an empty bar.
 */
function BookingFunnelCard(): React.JSX.Element {
  return (
    <ComingSoon block>
      <SectionCard aria-labelledby="vb-h" className="w-full">
        <SectionHeader
          description="Where visitors drop off"
          id="vb-h"
          title="Views to bookings"
        />
        <SectionBody className="flex flex-col gap-3.5">
          {STEPS.map((step) => (
            <div key={step}>
              <div className="mb-1.5 flex justify-between text-[13px]">
                <span>{step}</span>
                <b className="font-semibold text-muted-foreground tabular-nums">
                  —
                </b>
              </div>
              <ProgressBar label={`${step}, not available yet`} value={0} />
            </div>
          ))}
        </SectionBody>
      </SectionCard>
    </ComingSoon>
  )
}

export { BookingFunnelCard }
