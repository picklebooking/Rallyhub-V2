"use client"

import Link from "next/link"
import { CheckIcon, ChevronRightIcon } from "lucide-react"

import {
  ProgressBar,
  SectionBody,
  SectionCard,
  SectionHeader,
} from "@/components/venue-admin/ui"
import { SectionSkeleton } from "@/components/venue-admin/overview/section-state"
import { useCourts } from "@/hooks/venue-admin/use-courts"
import { usePaymentSettings } from "@/hooks/venue-admin/use-venue-admin"
import { setupSteps, setupSummary } from "@/lib/venue-admin/setup-checklist"
import { withVenueParam } from "@/lib/venue-admin/selected-venue"

/**
 * Shown while a venue is PENDING. The venue goes public by itself once all
 * three steps are done, so there is no "go live" button here.
 */
function SetupChecklist({
  venue,
  venueCount,
}: {
  venue: { id: string; name: string }
  venueCount: number
}): React.JSX.Element | null {
  const courts = useCourts(venue.id)
  const payment = usePaymentSettings(venue.id)

  // Setup progress is a nicety; if either read fails, stay out of the way.
  if (courts.isError || payment.isError) return null

  if (courts.isPending || payment.isPending || !courts.data || !payment.data) {
    return <SectionSkeleton className="h-48" label="Loading setup steps" />
  }

  const steps = setupSteps({
    activeCourts: courts.data.filter((court) => court.status === "ACTIVE")
      .length,
    hourlyRate: payment.data.hourlyRate,
    hasQr: payment.data.hasQr,
  })
  const { done, total } = setupSummary(steps)

  return (
    <SectionCard aria-labelledby="setup-checklist-title">
      <SectionHeader
        description={`${done} of ${total} done. Players can find and book your venue as soon as all three are finished.`}
        id="setup-checklist-title"
        title={`Finish setting up ${venue.name}`}
      />
      <SectionBody className="flex flex-col gap-4">
        <ProgressBar
          label={`${done} of ${total} setup steps done`}
          tone="ok"
          value={(done / total) * 100}
        />
        <ol className="flex flex-col divide-y divide-border">
          {steps.map((step) => (
            <li key={step.id}>
              {step.done ? (
                <div className="flex min-h-12 items-center gap-3 py-2">
                  <span
                    aria-hidden="true"
                    className="grid size-6 shrink-0 place-items-center rounded-full bg-ok-soft text-ok"
                  >
                    <CheckIcon className="size-3.5" />
                  </span>
                  <span className="text-muted-foreground line-through">
                    {step.label}
                  </span>
                  <span className="sr-only">Done</span>
                </div>
              ) : (
                <Link
                  className="group -mx-2 flex min-h-12 items-center gap-3 rounded-lg px-2 py-2 transition-colors outline-none hover:bg-surface-2 focus-visible:ring-3 focus-visible:ring-ring/50"
                  href={withVenueParam(step.path, venue.id, venueCount)}
                >
                  <span
                    aria-hidden="true"
                    className="size-6 shrink-0 rounded-full border-2 border-border"
                  />
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span className="font-semibold">{step.label}</span>
                    <span className="text-[12.5px] text-muted-foreground">
                      {step.hint}
                    </span>
                  </span>
                  <ChevronRightIcon
                    aria-hidden="true"
                    className="size-[18px] shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5"
                  />
                </Link>
              )}
            </li>
          ))}
        </ol>
      </SectionBody>
    </SectionCard>
  )
}

export { SetupChecklist }
