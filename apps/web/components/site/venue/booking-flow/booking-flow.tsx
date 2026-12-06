"use client"

import { useCallback, useState } from "react"
import { AlertCircleIcon, ArrowLeftIcon, InfoIcon } from "lucide-react"
import { MotionConfig } from "framer-motion"

import { Alert, AlertDescription } from "@workspace/ui/components/alert"
import { Button } from "@workspace/ui/components/button"
import { cn } from "@workspace/ui/lib/utils"

import {
  BookingStepPanel,
  BookingStepper,
  bookingSteps,
  type BookingStepId,
} from "@/components/site/booking/booking-stepper"

import { ActionBar } from "./action-bar"
import { LiveSummary } from "./live-summary"
import { StepAddons } from "./step-addons"
import { StepReview } from "./step-review"
import { StepTime } from "./step-time"
import type { BookingContext } from "./types"

type FlowStep = Exclude<BookingStepId, "payment">

const STEP_COPY: Record<FlowStep, { title: string; description: string }> = {
  time: {
    title: "Pick your date and time",
    description:
      "Tap the hours you want. Back-to-back hours on one court merge into a single session.",
  },
  addons: {
    title: "Gear up your session",
    description:
      "Everything here is optional. Rentals are held for the same time as your court.",
  },
  review: {
    title: "Review your booking",
    description: "Check the details, then reserve to hold your slot while you pay.",
  },
}

function hoursLabel(count: number): string {
  return `${count} ${count === 1 ? "hour" : "hours"} selected`
}

/** Orchestrates the in-page booking steps (Date & time, Add-ons, Review). Booking logic stays in the hooks. */
function BookingFlow({
  ctx,
  onExit,
}: {
  ctx: BookingContext
  onExit: () => void
}): React.JSX.Element {
  const { selection, flow, equipment } = ctx
  const [step, setStep] = useState<FlowStep>("time")
  const [direction, setDirection] = useState<1 | -1>(1)
  const [announcement, setAnnouncement] = useState("")
  /** The step whose heading takes focus when it mounts; null on first render so the page does not jump. */
  const [focusStep, setFocusStep] = useState<FlowStep | null>(null)

  const steps = bookingSteps(ctx.hasAddons)
  const order = steps.map((s) => s.id).filter((id): id is FlowStep => id !== "payment")
  const hasSelection = selection.selected.length > 0
  const timeReady = hasSelection && selection.converted.errors.length === 0

  const goTo = (next: FlowStep, dir: 1 | -1) => {
    const nextPosition = steps.findIndex((s) => s.id === next) + 1
    setDirection(dir)
    setStep(next)
    setFocusStep(next)
    setAnnouncement(`Step ${nextPosition} of ${steps.length}: ${STEP_COPY[next].title}`)
  }

  const [waiverAccepted, setWaiverAccepted] = useState(false)
  const [wasSubmitting, setWasSubmitting] = useState(false)
  const [resumeHandled, setResumeHandled] = useState(false)

  // Adjust state while rendering (not in an effect) when the step is no longer valid.
  if (step !== "time" && !hasSelection) goTo("time", -1)
  else if (step === "addons" && !ctx.hasAddons) goTo("review", 1)
  else if (step === "review" && equipment.status === "error") {
    // The stock check failed: the retry lives on Add-ons.
    goTo("addons", -1)
  } else if (wasSubmitting !== flow.isSubmitting) {
    setWasSubmitting(flow.isSubmitting)
    // Reserve was rejected over a rental: send the player to the picker that shows which one.
    if (wasSubmitting && step === "review" && flow.equipmentProblemId) {
      goTo("addons", -1)
    }
  } else if (!resumeHandled && selection.resumeNotice && hasSelection) {
    // Back from sign-in with the slots restored: rentals and Open Play were not saved, so offer them again.
    setResumeHandled(true)
    goTo(ctx.hasAddons ? "addons" : "review", 1)
  }

  const index = order.indexOf(step)
  const position = steps.findIndex((s) => s.id === step) + 1
  const copy = STEP_COPY[step]

  // Steps mount after the previous one exits, so focus the heading when it attaches.
  const focusHeading = useCallback((node: HTMLHeadingElement | null) => {
    node?.focus()
  }, [])

  const goBack = () => {
    const prev = order[index - 1]
    if (prev) goTo(prev, -1)
  }
  const goNext = () => {
    const next = order[index + 1]
    if (next) goTo(next, 1)
  }
  const onStepChange = (id: BookingStepId) => {
    if (id === "payment" || id === step || flow.isSubmitting) return
    const target = order.indexOf(id)
    if (target === -1 || target > index) return
    goTo(id, -1)
  }

  const nothingAdded = !equipment.hasItems && !(flow.openPlay && flow.allowOpenPlay)
  const total = hasSelection && ctx.total ? ctx.total : null
  const hours = hoursLabel(ctx.count)

  let bar: {
    label: string
    shortLabel: string
    hint: string
    disabled: boolean
    onCta: () => void
  }
  if (step === "time") {
    bar = {
      label: "Continue",
      shortLabel: "Continue",
      hint: hasSelection ? hours : "Pick at least one hour",
      disabled: !timeReady,
      onCta: goNext,
    }
  } else if (step === "addons") {
    bar = {
      label: nothingAdded ? "Skip to review" : "Continue",
      shortLabel: nothingAdded ? "Skip" : "Continue",
      hint: equipment.status === "error"
        ? "Retry the stock check to continue"
        : equipment.unverified
          ? "Checking rental stock…"
          : nothingAdded
            ? "Add-ons are optional"
            : hours,
      disabled: equipment.unverified,
      onCta: goNext,
    }
  } else {
    bar = {
      label: "Reserve and hold slot",
      shortLabel: "Reserve",
      hint: equipment.unverified
        ? "Checking rental stock…"
        : !waiverAccepted
          ? "Accept the waiver to continue"
          : hours,
      disabled: !flow.enabled || !waiverAccepted,
      onCta: () => void flow.reserve(),
    }
  }

  const showAside = step !== "review"

  return (
    <MotionConfig reducedMotion="user">
      <div className="grid min-w-0 grid-cols-1 gap-6 md:gap-8">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          {flow.isSubmitting ? null : (
            <Button
              className="min-h-11 rounded-full px-4"
              onClick={onExit}
              type="button"
              variant="outline"
            >
              <ArrowLeftIcon aria-hidden="true" data-icon="inline-start" />
              Back to venue
            </Button>
          )}
          <p className="min-w-0 text-sm text-muted-foreground">
            Booking at <span className="font-semibold text-foreground">{ctx.venue.name}</span>
          </p>
        </div>

        <BookingStepper
          current={step}
          onStepChange={flow.isSubmitting ? undefined : onStepChange}
          steps={steps}
        />

        <p aria-live="polite" className="sr-only" role="status">
          {announcement}
        </p>

        <div
          className={cn(
            "grid min-w-0 grid-cols-1 items-start gap-6 lg:gap-8",
            showAside && "lg:grid-cols-[minmax(0,1fr)_minmax(300px,380px)]"
          )}
        >
          <div className="grid min-w-0 grid-cols-1 gap-6 lg:col-start-1 lg:row-start-1">
            <BookingStepPanel direction={direction} stepKey={step}>
              <div className="grid min-w-0 grid-cols-1 gap-6">
                <div>
                  <p className="text-[13px] font-semibold tracking-[0.08em] text-muted-foreground uppercase">
                    Step {position} of {steps.length}
                  </p>
                  <h1
                    className="mt-1.5 rounded-md font-heading text-3xl font-semibold tracking-normal outline-none focus-visible:ring-3 focus-visible:ring-ring/50 md:text-4xl"
                    key={step}
                    ref={focusStep === step ? focusHeading : undefined}
                    tabIndex={-1}
                  >
                    {copy.title}
                  </h1>
                  <p className="mt-2 max-w-[52ch] leading-relaxed text-muted-foreground">
                    {copy.description}
                  </p>
                </div>

                <FlowNotices ctx={ctx} />

                {step === "time" ? <StepTime ctx={ctx} /> : null}
                {step === "addons" ? <StepAddons ctx={ctx} /> : null}
                {step === "review" ? (
                  <StepReview
                    ctx={ctx}
                    onWaiverChange={setWaiverAccepted}
                    waiverAccepted={waiverAccepted}
                  />
                ) : null}
              </div>
            </BookingStepPanel>

            {/* Inside the step column (not a grid cell of its own) so it has room to stick. */}
            <ActionBar
              backDisabled={flow.isSubmitting}
              ctaDisabled={bar.disabled}
              ctaLabel={bar.label}
              ctaShortLabel={bar.shortLabel}
              hint={bar.hint}
              isLoading={step === "review" && flow.isSubmitting}
              loadingText="Reserving…"
              onBack={index > 0 ? goBack : undefined}
              onCta={bar.onCta}
              total={total}
            />
          </div>

          {showAside ? (
            <aside
              aria-label="Booking summary"
              className="min-w-0 lg:sticky lg:top-6 lg:col-start-2 lg:row-start-1"
            >
              <LiveSummary canRemove={step === "time" && !flow.isSubmitting} ctx={ctx} />
            </aside>
          ) : null}
        </div>
      </div>
    </MotionConfig>
  )
}

/** Errors and notices from the hooks, shown inside the flow above the step body. */
function FlowNotices({ ctx }: { ctx: BookingContext }) {
  const { flow, selection } = ctx
  const errors = selection.converted.errors
  if (!flow.error && !selection.resumeNotice && errors.length === 0) return null
  return (
    <div className="grid gap-2.5">
      {flow.error ? (
        <Alert variant="destructive">
          <AlertCircleIcon aria-hidden="true" />
          <AlertDescription>{flow.error}</AlertDescription>
        </Alert>
      ) : null}
      {errors.map((message) => (
        <Alert key={message} variant="destructive">
          <AlertCircleIcon aria-hidden="true" />
          <AlertDescription>{message}</AlertDescription>
        </Alert>
      ))}
      {selection.resumeNotice ? (
        <Alert role="status">
          <InfoIcon aria-hidden="true" />
          <AlertDescription>{selection.resumeNotice}</AlertDescription>
        </Alert>
      ) : null}
    </div>
  )
}

export { BookingFlow }
