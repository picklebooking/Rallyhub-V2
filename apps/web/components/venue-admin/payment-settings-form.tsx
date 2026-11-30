"use client"

import { useEffect } from "react"
import { zodResolver } from "@hookform/resolvers/zod"
import { RiCheckLine } from "@remixicon/react"
import { useForm } from "react-hook-form"

import { Button } from "@workspace/ui/components/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/card"
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@workspace/ui/components/field"
import { Input } from "@workspace/ui/components/input"
import { Skeleton } from "@workspace/ui/components/skeleton"

import {
  usePaymentSettings,
  useSavePaymentSettings,
} from "@/hooks/venue-admin/use-venue-admin"
import {
  paymentSettingsDefaults,
  paymentSettingsSchema,
  toPaymentSettingsRequest,
  type PaymentSettingsValues,
} from "@/lib/validations/payment-settings"

function PaymentSettingsForm({ venueId }: { venueId: string }) {
  const settings = usePaymentSettings(venueId)
  const save = useSavePaymentSettings(venueId)
  const form = useForm<PaymentSettingsValues>({
    resolver: zodResolver(paymentSettingsSchema),
    defaultValues: paymentSettingsDefaults(undefined),
  })

  // Load the saved values once they arrive (and again if the venue changes).
  useEffect(() => {
    if (settings.data) form.reset(paymentSettingsDefaults(settings.data))
  }, [settings.data, form])

  const errors = form.formState.errors

  return (
    <Card>
      <CardHeader>
        <CardTitle>Hourly rates</CardTitle>
        <CardDescription>
          Players see these prices and pay you by QR. Both rates are in pesos.
          {settings.data &&
          (!settings.data.hourlyRate || !settings.data.hasQr) ? (
            <>
              {" "}
              Online booking stays off for this venue until an hourly rate and a
              QR code are set.
            </>
          ) : null}
        </CardDescription>
      </CardHeader>
      <CardContent>
        {settings.isPending ? (
          <div className="space-y-3">
            <Skeleton className="h-9 w-full" />
            <Skeleton className="h-9 w-full" />
          </div>
        ) : settings.isError ? (
          <p className="text-sm text-destructive" role="alert">
            Couldn&apos;t load the saved rates. Refresh the page to try again.
          </p>
        ) : (
          <form
            noValidate
            onSubmit={form.handleSubmit((values) =>
              save.mutate(toPaymentSettingsRequest(values))
            )}
          >
            <FieldGroup>
              <div className="grid gap-4 sm:grid-cols-3">
                <Field data-invalid={!!errors.hourlyRate}>
                  <FieldLabel htmlFor="payment-hourly-rate">
                    Hourly rate
                  </FieldLabel>
                  <Input
                    id="payment-hourly-rate"
                    inputMode="decimal"
                    placeholder="800"
                    aria-invalid={!!errors.hourlyRate}
                    {...form.register("hourlyRate")}
                  />
                  <FieldError errors={[errors.hourlyRate]} />
                </Field>
                <Field data-invalid={!!errors.eveningRate}>
                  <FieldLabel htmlFor="payment-evening-rate">
                    Evening rate (optional)
                  </FieldLabel>
                  <Input
                    id="payment-evening-rate"
                    inputMode="decimal"
                    placeholder="Same as hourly"
                    aria-invalid={!!errors.eveningRate}
                    {...form.register("eveningRate")}
                  />
                  <FieldError errors={[errors.eveningRate]} />
                </Field>
                <Field data-invalid={!!errors.eveningStart}>
                  <FieldLabel htmlFor="payment-evening-start">
                    Evening starts
                  </FieldLabel>
                  <Input
                    id="payment-evening-start"
                    placeholder="17:00"
                    aria-invalid={!!errors.eveningStart}
                    {...form.register("eveningStart")}
                  />
                  <FieldError errors={[errors.eveningStart]} />
                </Field>
              </div>
              <FieldDescription>
                A booking that crosses the evening start is priced hour by hour.
                Leave the evening rate empty to charge the hourly rate all day.
              </FieldDescription>
              <div>
                <Button isLoading={save.isPending} type="submit">
                  <RiCheckLine data-icon="inline-start" />
                  {save.isPending ? "Saving…" : "Save rates"}
                </Button>
              </div>
            </FieldGroup>
          </form>
        )}
      </CardContent>
    </Card>
  )
}

export { PaymentSettingsForm }
