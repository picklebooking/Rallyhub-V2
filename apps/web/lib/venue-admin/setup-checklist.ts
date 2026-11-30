type SetupInputs = {
  /** Courts with status ACTIVE. Maintenance and inactive courts don't count. */
  activeCourts: number
  hourlyRate: string | null
  hasQr: boolean
}

type SetupStep = {
  id: "courts" | "rates" | "qr"
  label: string
  /** What to do when the step is open. */
  hint: string
  done: boolean
  path: string
}

/** The three things the API needs before it makes a new venue public. */
function setupSteps({
  activeCourts,
  hourlyRate,
  hasQr,
}: SetupInputs): SetupStep[] {
  return [
    {
      id: "courts",
      label: "Add a court",
      hint: "Players book courts, so add at least one that's open for play.",
      done: activeCourts > 0,
      path: "/venue-admin/courts",
    },
    {
      id: "rates",
      label: "Set your hourly rate",
      hint: "Players see this price before they reserve.",
      done: !!hourlyRate && hourlyRate.trim() !== "",
      path: "/venue-admin/rates",
    },
    {
      id: "qr",
      label: "Upload your payment QR",
      hint: "Players pay you by QR, so upload the one you want them to scan.",
      done: hasQr,
      path: "/venue-admin/payments/settings",
    },
  ]
}

function setupSummary(steps: readonly SetupStep[]): {
  done: number
  total: number
  complete: boolean
} {
  const done = steps.filter((step) => step.done).length
  return { done, total: steps.length, complete: done === steps.length }
}

type LiveState = { sawPending: boolean; dismissed: boolean }

/**
 * The one-time "you're live" message appears only for an owner who watched the
 * venue wait in PENDING and now finds it ACTIVE, and only until dismissed.
 */
function showLiveNotice(status: string, state: LiveState): boolean {
  return status === "ACTIVE" && state.sawPending && !state.dismissed
}

export { setupSteps, setupSummary, showLiveNotice }
export type { LiveState, SetupInputs, SetupStep }
