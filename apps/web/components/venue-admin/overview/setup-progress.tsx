"use client"

import { ImageIcon } from "lucide-react"

import { ProgressBar } from "@/components/venue-admin/ui"
import { useCourts } from "@/hooks/venue-admin/use-courts"
import { useVenueImages } from "@/hooks/venue-admin/use-venue-settings"
import { usePaymentSettings } from "@/hooks/venue-admin/use-venue-admin"
import { profileProgress } from "@/lib/venue-admin/setup-checklist"

/** Footer of the attention card: how complete the venue profile is. Hidden until all reads land. */
function SetupProgress({
  venueId,
}: {
  venueId: string
}): React.JSX.Element | null {
  const courts = useCourts(venueId)
  const payment = usePaymentSettings(venueId)
  const images = useVenueImages(venueId)
  if (!courts.data || !payment.data || !images.data) return null

  const { done, total, next } = profileProgress({
    activeCourts: courts.data.filter((court) => court.status === "ACTIVE")
      .length,
    hourlyRate: payment.data.hourlyRate,
    hasQr: payment.data.hasQr,
    hasCover: !!images.data.cover,
  })

  return (
    <div className="border-t border-border p-5">
      <div className="mb-2 flex items-center justify-between">
        <b className="font-semibold">Setup checklist</b>
        <span className="text-[12.5px] text-muted-foreground">
          {done} of {total} done
        </span>
      </div>
      <ProgressBar
        label={`${done} of ${total} setup steps done`}
        tone="ok"
        value={(done / total) * 100}
      />
      <div className="mt-3 flex items-center gap-2 text-[12.5px]">
        <ImageIcon
          aria-hidden="true"
          className="size-[15px] text-muted-foreground"
        />
        <span className="text-muted-foreground">
          {next ? `Next: ${next}` : "Your venue profile is complete"}
        </span>
      </div>
    </div>
  )
}

export { SetupProgress }
