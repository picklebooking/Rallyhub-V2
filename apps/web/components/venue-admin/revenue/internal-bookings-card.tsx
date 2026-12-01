import {
  ComingSoon,
  SectionBody,
  SectionCard,
  SectionHeader,
} from "@/components/venue-admin/ui"

/** Club-use bookings, kept out of money in and net revenue. Nothing to show until it is backed. */
function InternalBookingsCard(): React.JSX.Element {
  return (
    <ComingSoon block className="rounded-xl">
      <SectionCard aria-labelledby="internal-bookings-title" className="w-full">
        <SectionHeader
          description="Non-cash. Left out of money in and net revenue."
          id="internal-bookings-title"
          title="Internal bookings"
        />
        <SectionBody>
          <b className="font-heading text-[26px] font-semibold tabular-nums">—</b>
          <p className="mt-1 text-[13px] text-muted-foreground">
            — bookings · — hrs of club use
          </p>
        </SectionBody>
      </SectionCard>
    </ComingSoon>
  )
}

export { InternalBookingsCard }
