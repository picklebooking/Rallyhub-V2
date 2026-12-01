"use client"

import { ChevronLeft, ChevronRight } from "lucide-react"

import { Button } from "@workspace/ui/components/button"

import { ComingSoon } from "@/components/venue-admin/ui"
import { useNow } from "@/hooks/venue-admin/use-now"

const MONTH_FORMAT = new Intl.DateTimeFormat("en-US", {
  month: "long",
  year: "numeric",
})

/** The current month as "November 2026"; "—" until the client clock is known. */
function useCurrentMonthLabel(): string {
  const now = useNow()
  return now ? MONTH_FORMAT.format(now) : "—"
}

/** One month step. Stepping has no backend yet, so it only shows "Coming soon". */
function StepButton({
  direction,
}: {
  direction: "previous" | "next"
}): React.JSX.Element {
  const Icon = direction === "previous" ? ChevronLeft : ChevronRight
  return (
    <ComingSoon>
      <Button
        aria-disabled="true"
        aria-label={direction === "previous" ? "Previous month" : "Next month"}
        className="size-9 rounded-lg border-border bg-card text-muted-foreground shadow-none"
        disabled
        size="icon"
        type="button"
        variant="outline"
      >
        <Icon className="size-[18px]" />
      </Button>
    </ComingSoon>
  )
}

/** Previous and next month buttons without a label (for a header actions slot). */
function MonthStepperButtons(): React.JSX.Element {
  return (
    <div className="flex items-center gap-2">
      <StepButton direction="previous" />
      <StepButton direction="next" />
    </div>
  )
}

/** Previous button, the current month, next button. */
function MonthStepper(): React.JSX.Element {
  const label = useCurrentMonthLabel()
  return (
    <div className="flex items-center gap-2">
      <StepButton direction="previous" />
      <b className="min-w-[8.5rem] text-center font-semibold tabular-nums">
        {label}
      </b>
      <StepButton direction="next" />
    </div>
  )
}

export { MonthStepper, MonthStepperButtons, useCurrentMonthLabel }
