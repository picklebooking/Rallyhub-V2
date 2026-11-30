"use client"

import { useState } from "react"
import { FormProvider, useForm, useWatch } from "react-hook-form"
import { toast } from "sonner"
import type {
  VenueBookingSettingsResponse,
  VenuePaymentSettingsResponse,
} from "@workspace/shared"

import { HoursCard } from "@/components/venue-admin/rates/hours-card"
import { InsightCard } from "@/components/venue-admin/rates/insight-card"
import { PreviewCard } from "@/components/venue-admin/rates/preview-card"
import { RatesCard } from "@/components/venue-admin/rates/rates-card"
import { buildPreview } from "@/components/venue-admin/rates/rates-view"
import { RulesCard } from "@/components/venue-admin/rates/rules-card"
import { UnsavedBar } from "@/components/venue-admin/rates/unsaved-bar"
import {
  useResetBookingSettings,
  useSaveBookingSettings,
} from "@/hooks/venue-admin/use-booking-settings"
import { useSaveRates } from "@/hooks/venue-admin/use-venue-settings"
import { getApiErrorMessage } from "@/lib/api/api-error"
import { toForm } from "@/lib/venue-admin/booking-settings-form"
import {
  diffValues,
  ratesHoursDefaults,
  ratesHoursResolver,
  toBookingRequest,
  toRatesRequest,
  withBookingFrom,
  withRatesFrom,
  type RatesHoursValues,
} from "@/lib/validations/rates-hours"

type RatesEditorProps = {
  venueId: string
  booking: VenueBookingSettingsResponse
  payment: VenuePaymentSettingsResponse
}

function failureMessage(what: string, reason: unknown): string {
  return `${what} could not be saved. ${getApiErrorMessage(reason)}`
}

function RatesEditor({
  venueId,
  booking,
  payment,
}: RatesEditorProps): React.JSX.Element {
  const saveBooking = useSaveBookingSettings(venueId)
  const saveRates = useSaveRates(venueId)
  const reset = useResetBookingSettings(venueId)

  const [baseline, setBaseline] = useState<RatesHoursValues>(() =>
    ratesHoursDefaults(booking, payment)
  )
  const [saveError, setSaveError] = useState<string | null>(null)
  const [isSaving, setIsSaving] = useState(false)

  const form = useForm<RatesHoursValues>({
    defaultValues: baseline,
    resolver: ratesHoursResolver(baseline),
  })
  // Every field has a default, so the watched values are complete.
  const values = useWatch({ control: form.control }) as RatesHoursValues
  const changes = diffValues(baseline, values)

  const commit = (next: RatesHoursValues): void => {
    setBaseline(next)
  }

  const onSubmit = async (submitted: RatesHoursValues): Promise<void> => {
    const bookingRequest = changes.bookingDirty
      ? toBookingRequest(submitted)
      : null
    const ratesRequest = changes.ratesDirty ? toRatesRequest(submitted) : null
    if (!bookingRequest && !ratesRequest) return

    setIsSaving(true)
    setSaveError(null)
    const [bookingResult, ratesResult] = await Promise.allSettled([
      bookingRequest ? saveBooking.mutateAsync(bookingRequest) : null,
      ratesRequest ? saveRates.mutateAsync(ratesRequest) : null,
    ])
    setIsSaving(false)

    let next = baseline
    if (bookingRequest && bookingResult.status === "fulfilled")
      next = withBookingFrom(next, submitted)
    if (ratesRequest && ratesResult.status === "fulfilled")
      next = withRatesFrom(next, submitted)
    commit(next)

    const problems: string[] = []
    if (bookingResult.status === "rejected")
      problems.push(failureMessage("Hours and rules", bookingResult.reason))
    if (ratesResult.status === "rejected")
      problems.push(failureMessage("Rates", ratesResult.reason))

    if (problems.length === 0) {
      toast.success("Rates and hours saved")
      return
    }
    const savedOne = bookingRequest && ratesRequest && problems.length === 1
    setSaveError(
      savedOne ? `${problems[0]} The other part was saved.` : problems.join(" ")
    )
    toast.error("Some changes were not saved")
  }

  const onDiscard = (): void => {
    form.reset(baseline)
    setSaveError(null)
  }

  const onReset = async (): Promise<boolean> => {
    try {
      const data = await reset.mutateAsync()
      const fresh = toForm(data)
      commit(withBookingFrom(baseline, fresh))
      form.reset(withBookingFrom(form.getValues(), fresh))
      toast.success("Hours and rules reset to default")
      return true
    } catch (error) {
      toast.error(getApiErrorMessage(error))
      return false
    }
  }

  return (
    <FormProvider {...form}>
      <form
        className="grid grid-cols-[minmax(0,1fr)_minmax(0,320px)] items-start gap-5 max-[900px]:grid-cols-1"
        noValidate
        onSubmit={form.handleSubmit(onSubmit)}
      >
        <div className="flex flex-col gap-5">
          <HoursCard />
          <RulesCard
            isDefault={booking.isDefault}
            isResetting={reset.isPending}
            onReset={onReset}
          />
          <RatesCard />
        </div>
        <div className="flex flex-col gap-5">
          <PreviewCard
            model={buildPreview(baseline, booking.timezone, new Date())}
          />
          <InsightCard />
          {changes.labels.length > 0 ? (
            <UnsavedBar
              error={saveError}
              isSaving={isSaving}
              labels={changes.labels}
              onDiscard={onDiscard}
            />
          ) : null}
        </div>
      </form>
    </FormProvider>
  )
}

export { RatesEditor }
