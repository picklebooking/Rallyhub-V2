"use client"

import { useEffect, useRef, useState, type FormEvent } from "react"
import { zodResolver } from "@hookform/resolvers/zod"
import { AnimatePresence, motion, useReducedMotion } from "framer-motion"
import { RiArrowRightLine } from "@remixicon/react"
import { useRouter } from "next/navigation"
import { FormProvider, useForm, type FieldPath } from "react-hook-form"
import { toast } from "sonner"

import { Button } from "@workspace/ui/components/button"

import { OnboardStepper } from "@/components/site/onboarding/onboard-stepper"
import { headingId } from "@/components/site/onboarding/onboard-steps"
import { StepStage } from "@/components/site/onboarding/step-stage"
import { CourtsStep } from "@/components/site/onboarding/steps/courts-step"
import { PaymentStep } from "@/components/site/onboarding/steps/payment-step"
import { RatesStep } from "@/components/site/onboarding/steps/rates-step"
import { ReviewStep } from "@/components/site/onboarding/steps/review-step"
import { VenueStep } from "@/components/site/onboarding/steps/venue-step"
import { SuccessView } from "@/components/site/onboarding/success-view"
import {
  useOnboardingQrUpload,
  useRedeemInvite,
} from "@/hooks/owner-invites/use-owner-invite"
import { OwnerInviteApiError } from "@/lib/api/owner-invites"
import { inviteProblem, redeemFieldError } from "@/lib/onboarding/invite-errors"
import {
  apiMessageField,
  onboardDefaults,
  onboardSchema,
  STEP_KEYS,
  toRedeemRequest,
  type OnboardSectionKey,
  type OnboardValues,
} from "@/lib/validations/onboard"

const LAST = STEP_KEYS.length - 1
const SECTIONS = STEP_KEYS.filter(
  (key): key is OnboardSectionKey => key !== "review"
)

const PRIMARY =
  "h-[52px] rounded-full px-7 text-[15.5px] font-bold shadow-none active:not-aria-[haspopup]:scale-[0.97]"

type Finished = { venueName: string; uploadingQr: boolean }

function OnboardWizard({ token }: { token: string }) {
  const router = useRouter()
  const reduce = useReducedMotion() ?? false
  const redeem = useRedeemInvite()
  const qrUpload = useOnboardingQrUpload()
  const form = useForm<OnboardValues>({
    resolver: zodResolver(onboardSchema),
    defaultValues: onboardDefaults,
  })
  const [step, setStep] = useState(0)
  // Furthest step reached, so earlier steps stay completed after jumping back.
  const [reached, setReached] = useState(0)
  const [direction, setDirection] = useState(1)
  const [formError, setFormError] = useState<string | null>(null)
  const [finished, setFinished] = useState<Finished | null>(null)
  const card = useRef<HTMLElement>(null)
  const firstRender = useRef(true)
  // Set synchronously so a second Enter or click cannot start another redeem.
  const submitting = useRef(false)
  // A field the API rejected; focused instead of the heading once its step mounts.
  const focusField = useRef<FieldPath<OnboardValues> | null>(null)
  // Sections that failed a Continue: they revalidate live so errors clear as they are fixed.
  const failed = useRef(new Set<OnboardSectionKey>())

  useEffect(() => {
    return form.subscribe({
      formState: { values: true },
      callback: ({ name }) => {
        const section = name?.split(".")[0] as OnboardSectionKey | undefined
        if (section && failed.current.has(section)) void form.trigger(section)
      },
    })
  }, [form])

  // Move focus to the new step's heading (or the field the API rejected) so
  // keyboard and screen reader users follow along.
  const stepKey = finished ? "done" : STEP_KEYS[step]!
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false
      return
    }
    const frame = requestAnimationFrame(() => {
      const field = focusField.current
      focusField.current = null
      if (field) form.setFocus(field, { shouldSelect: true })
      if (!field || !card.current?.contains(document.activeElement))
        document
          .getElementById(headingId(stepKey))
          ?.focus({ preventScroll: true })
      const top = card.current?.getBoundingClientRect().top ?? 0
      if (top < 0)
        card.current?.scrollIntoView({
          block: "start",
          behavior: reduce ? "auto" : "smooth",
        })
    })
    return () => cancelAnimationFrame(frame)
  }, [stepKey, reduce, form])

  const busy = redeem.isPending || finished !== null

  function show(next: number) {
    setDirection(next >= step ? 1 : -1)
    setStep(next)
    setReached((furthest) => Math.max(furthest, next))
  }

  async function validateSection(section: OnboardSectionKey) {
    const ok = await form.trigger(section, { shouldFocus: true })
    if (ok) failed.current.delete(section)
    else failed.current.add(section)
    return ok
  }

  /**
   * Back is always allowed. Forward (Continue, or a reached step in the
   * stepper) first checks every step in between, since an edit made after
   * jumping back can invalidate a later step (e.g. hours vs evening start).
   */
  async function goTo(next: number) {
    if (busy || submitting.current || next === step) return
    if (next < step) {
      show(next)
      return
    }
    for (let index = step; index < next; index += 1) {
      const key = STEP_KEYS[index]!
      if (key === "review") continue
      if (!(await validateSection(key))) {
        if (index !== step) show(index)
        return
      }
    }
    show(next)
  }

  function showFieldError(
    section: OnboardSectionKey,
    field: FieldPath<OnboardValues> | undefined,
    message: string
  ) {
    failed.current.add(section)
    if (field) {
      form.setError(field, { message })
      focusField.current = field
    }
    show(STEP_KEYS.indexOf(section))
  }

  async function submit() {
    if (submitting.current) return
    submitting.current = true
    let done = false
    try {
      setFormError(null)
      for (const section of SECTIONS) {
        if (!(await form.trigger(section))) {
          failed.current.add(section)
          show(STEP_KEYS.indexOf(section))
          return
        }
      }
      const values = form.getValues()
      let venueId: string
      try {
        const created = await redeem.mutateAsync(
          toRedeemRequest(token, values)
        )
        venueId = created.venue.id
      } catch (failure: unknown) {
        const code =
          failure instanceof OwnerInviteApiError ? failure.code : null
        const slugError = redeemFieldError(code)
        if (slugError) {
          showFieldError("venue", "venue.slug", slugError.message)
          return
        }
        if (
          failure instanceof OwnerInviteApiError &&
          failure.statusCode === 400
        ) {
          const problem = apiMessageField(failure.message)
          if (problem?.field)
            showFieldError(problem.section, problem.field, failure.message)
          else {
            setFormError(failure.message)
            if (problem) show(STEP_KEYS.indexOf(problem.section))
          }
          return
        }
        setFormError(inviteProblem(code).description)
        return
      }

      done = true
      const qrFile =
        values.payment.mode === "MANUAL_QR" ? values.payment.qrFile : null
      setDirection(1)
      setFinished({ venueName: values.venue.venueName, uploadingQr: !!qrFile })
      if (qrFile) {
        try {
          await qrUpload.mutateAsync({ venueId, file: qrFile })
        } catch {
          toast.error(
            "Your venue was created, but the QR upload failed. You can upload it again in payment settings."
          )
        }
        setFinished({ venueName: values.venue.venueName, uploadingQr: false })
      }
      // Select the new venue; an existing owner would otherwise land on their first one.
      router.replace(`/venue-admin?venue=${encodeURIComponent(venueId)}`)
      router.refresh()
    } finally {
      // Stays set after success: the invite is spent and we are navigating away.
      if (!done) submitting.current = false
    }
  }

  async function onPrimary(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy || submitting.current) return
    if (STEP_KEYS[step] === "review") await submit()
    else await goTo(step + 1)
  }

  return (
    <FormProvider {...form}>
      <OnboardStepper
        current={step}
        finished={finished !== null}
        onSelect={(index) => void goTo(index)}
        reached={reached}
      />
      <main
        className="scroll-mt-4 rounded-[28px] border border-border bg-card p-5 text-card-foreground shadow-[0_18px_48px_-18px] shadow-ink/20 sm:p-9 dark:shadow-ink-band/80"
        ref={card}
      >
        <form noValidate onSubmit={onPrimary}>
          <StepStage direction={direction} stepKey={stepKey}>
            {finished ? (
              <SuccessView
                uploadingQr={finished.uploadingQr}
                venueName={finished.venueName}
              />
            ) : stepKey === "venue" ? (
              <VenueStep />
            ) : stepKey === "courts" ? (
              <CourtsStep />
            ) : stepKey === "rates" ? (
              <RatesStep />
            ) : stepKey === "payment" ? (
              <PaymentStep />
            ) : (
              <ReviewStep onEdit={(index) => void goTo(index)} />
            )}
          </StepStage>

          {finished ? null : (
            <>
              {formError ? (
                <p className="mt-6 text-sm text-destructive" role="alert">
                  {formError}
                </p>
              ) : null}
              <div className="mt-7 flex items-center justify-between gap-3 border-t border-border pt-5">
                <AnimatePresence initial={false}>
                  {step > 0 ? (
                    <motion.div
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: reduce ? 0 : -8 }}
                      initial={{ opacity: 0, x: reduce ? 0 : -8 }}
                      transition={{ duration: 0.2 }}
                    >
                      <Button
                        className="h-[52px] rounded-full px-4 text-[15.5px] font-bold text-muted-foreground"
                        disabled={busy}
                        onClick={() => void goTo(step - 1)}
                        type="button"
                        variant="ghost"
                      >
                        Back
                      </Button>
                    </motion.div>
                  ) : null}
                </AnimatePresence>
                <Button
                  className={`${PRIMARY} group/next ml-auto`}
                  isLoading={redeem.isPending}
                  loadingText="Setting up…"
                  type="submit"
                >
                  {step === LAST ? "Create my venue" : "Continue"}
                  <RiArrowRightLine
                    className="size-[18px] transition-transform duration-300 group-hover/next:translate-x-[3px]"
                    data-icon="inline-end"
                  />
                </Button>
              </div>
            </>
          )}
        </form>
      </main>
    </FormProvider>
  )
}

export { OnboardWizard }
