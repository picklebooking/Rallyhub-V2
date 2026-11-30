"use client"

import Link from "next/link"
import { RiArrowRightSLine, RiCheckLine } from "@remixicon/react"

import { Skeleton } from "@workspace/ui/components/skeleton"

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
}) {
  const courts = useCourts(venue.id)
  const payment = usePaymentSettings(venue.id)

  // Setup progress is a nicety; if either read fails, stay out of the way.
  if (courts.isError || payment.isError) return null

  if (courts.isPending || payment.isPending || !courts.data || !payment.data) {
    return (
      <Skeleton
        aria-label="Loading setup steps"
        className="h-48 w-full rounded-[24px]"
        role="status"
      />
    )
  }

  const steps = setupSteps({
    activeCourts: courts.data.filter((court) => court.status === "ACTIVE")
      .length,
    hourlyRate: payment.data.hourlyRate,
    hasQr: payment.data.hasQr,
  })
  const { done, total } = setupSummary(steps)

  return (
    <section
      aria-labelledby="setup-checklist-title"
      className="flex flex-col gap-5 rounded-[24px] border border-border bg-card p-6"
    >
      <div className="space-y-1.5">
        <h2
          className="font-heading text-xl font-semibold tracking-normal"
          id="setup-checklist-title"
        >
          Finish setting up {venue.name}
        </h2>
        <p className="text-sm text-muted-foreground">
          {done} of {total} done. Players can find and book your venue as soon
          as all three are finished.
        </p>
      </div>
      <ol className="flex flex-col divide-y divide-border">
        {steps.map((step) => (
          <li key={step.id}>
            {step.done ? (
              <div className="flex min-h-14 items-center gap-3 py-2">
                <span
                  aria-hidden="true"
                  className="flex size-7 shrink-0 items-center justify-center rounded-full bg-success-soft text-success-soft-foreground"
                >
                  <RiCheckLine className="size-4" />
                </span>
                <span className="text-sm text-muted-foreground line-through">
                  {step.label}
                </span>
                <span className="sr-only">Done</span>
              </div>
            ) : (
              <Link
                className="group -mx-2 flex min-h-14 items-center gap-3 rounded-xl px-2 py-2 transition-colors outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50"
                href={withVenueParam(step.path, venue.id, venueCount)}
              >
                <span
                  aria-hidden="true"
                  className="size-7 shrink-0 rounded-full border-2 border-border"
                />
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="text-sm font-semibold">{step.label}</span>
                  <span className="text-[13px] text-muted-foreground">
                    {step.hint}
                  </span>
                </span>
                <RiArrowRightSLine
                  aria-hidden="true"
                  className="size-5 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5"
                />
              </Link>
            )}
          </li>
        ))}
      </ol>
    </section>
  )
}

export { SetupChecklist }
