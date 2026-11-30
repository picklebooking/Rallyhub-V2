"use client"

import { useEffect, useState } from "react"
import { zodResolver } from "@hookform/resolvers/zod"
import { Controller, useForm, useWatch } from "react-hook-form"
import { useRouter } from "next/navigation"

import { Button } from "@workspace/ui/components/button"
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@workspace/ui/components/field"
import { Input } from "@workspace/ui/components/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@workspace/ui/components/select"

import { useRedeemInvite } from "@/hooks/owner-invites/use-owner-invite"
import { OwnerInviteApiError } from "@/lib/api/owner-invites"
import { inviteProblem, redeemFieldError } from "@/lib/onboarding/invite-errors"
import {
  onboardDefaults,
  onboardSchema,
  slugFromName,
  toRedeemRequest,
  type OnboardValues,
} from "@/lib/validations/onboard"

const TIMEZONES = [
  { value: "Asia/Manila", label: "Philippines (Asia/Manila)" },
  { value: "Asia/Singapore", label: "Singapore (Asia/Singapore)" },
  { value: "Asia/Kuala_Lumpur", label: "Malaysia (Asia/Kuala_Lumpur)" },
  { value: "Asia/Jakarta", label: "Indonesia, Jakarta (Asia/Jakarta)" },
  { value: "Asia/Bangkok", label: "Thailand (Asia/Bangkok)" },
  { value: "Asia/Ho_Chi_Minh", label: "Vietnam (Asia/Ho_Chi_Minh)" },
]

const PRIMARY =
  "h-14 w-full rounded-full border-transparent bg-primary text-base font-bold text-primary-foreground shadow-none hover:border-transparent hover:bg-primary/90 min-[860px]:h-[54px]"
const INPUT = "h-12 rounded-2xl border-input bg-background px-4 text-base"

function OnboardForm({ token }: { token: string }) {
  const router = useRouter()
  const redeem = useRedeemInvite()
  const [formError, setFormError] = useState<string | null>(null)
  const form = useForm<OnboardValues>({
    resolver: zodResolver(onboardSchema),
    defaultValues: onboardDefaults,
  })
  const errors = form.formState.errors
  const venueName = useWatch({ control: form.control, name: "venueName" })
  const slug = useWatch({ control: form.control, name: "slug" })
  const slugEdited = !!form.formState.dirtyFields.slug

  // Suggest a booking URL from the venue name until the owner types their own.
  useEffect(() => {
    if (!slugEdited) form.setValue("slug", slugFromName(venueName))
  }, [venueName, slugEdited, form])

  async function onSubmit(values: OnboardValues) {
    setFormError(null)
    try {
      const created = await redeem.mutateAsync(toRedeemRequest(token, values))
      // Select the new venue; an existing owner would otherwise land on their first one.
      router.replace(
        `/venue-admin?venue=${encodeURIComponent(created.venue.id)}`
      )
      router.refresh()
    } catch (failure: unknown) {
      const code = failure instanceof OwnerInviteApiError ? failure.code : null
      const field = redeemFieldError(code)
      if (field) {
        form.setError(field.field, { message: field.message })
        return
      }
      if (
        failure instanceof OwnerInviteApiError &&
        failure.statusCode === 400
      ) {
        setFormError(failure.message)
        return
      }
      setFormError(
        code ? inviteProblem(code).description : inviteProblem(null).description
      )
    }
  }

  return (
    <form noValidate onSubmit={form.handleSubmit(onSubmit)}>
      <FieldGroup>
        <Field data-invalid={!!errors.businessName}>
          <FieldLabel htmlFor="onboard-business">Business name</FieldLabel>
          <Input
            aria-invalid={!!errors.businessName}
            autoComplete="organization"
            className={INPUT}
            id="onboard-business"
            {...form.register("businessName")}
          />
          <FieldError errors={[errors.businessName]} />
        </Field>
        <Field data-invalid={!!errors.venueName}>
          <FieldLabel htmlFor="onboard-venue">Venue name</FieldLabel>
          <Input
            aria-invalid={!!errors.venueName}
            className={INPUT}
            id="onboard-venue"
            {...form.register("venueName")}
          />
          <FieldError errors={[errors.venueName]} />
        </Field>
        <Field data-invalid={!!errors.slug}>
          <FieldLabel htmlFor="onboard-slug">Booking URL</FieldLabel>
          <Input
            aria-describedby="onboard-slug-hint"
            aria-invalid={!!errors.slug}
            autoCapitalize="none"
            autoCorrect="off"
            className={INPUT}
            id="onboard-slug"
            spellCheck={false}
            {...form.register("slug")}
          />
          <FieldDescription id="onboard-slug-hint">
            Players find you at /venues/
            <strong>{slug || "your-venue"}</strong>. Lowercase letters, numbers
            and hyphens.
          </FieldDescription>
          <FieldError errors={[errors.slug]} />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field data-invalid={!!errors.city}>
            <FieldLabel htmlFor="onboard-city">City (optional)</FieldLabel>
            <Input
              aria-invalid={!!errors.city}
              className={INPUT}
              id="onboard-city"
              {...form.register("city")}
            />
            <FieldError errors={[errors.city]} />
          </Field>
          <Field data-invalid={!!errors.phone}>
            <FieldLabel htmlFor="onboard-phone">Phone (optional)</FieldLabel>
            <Input
              aria-invalid={!!errors.phone}
              autoComplete="tel"
              className={INPUT}
              id="onboard-phone"
              inputMode="tel"
              {...form.register("phone")}
            />
            <FieldError errors={[errors.phone]} />
          </Field>
        </div>
        <Field>
          <FieldLabel htmlFor="onboard-timezone">Timezone</FieldLabel>
          <Controller
            control={form.control}
            name="timezone"
            render={({ field }) => (
              <Select onValueChange={field.onChange} value={field.value}>
                <SelectTrigger
                  className="h-12 w-full rounded-2xl"
                  id="onboard-timezone"
                >
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {TIMEZONES.map((zone) => (
                    <SelectItem key={zone.value} value={zone.value}>
                      {zone.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          />
          <FieldDescription>
            Bookings are checked against your opening hours in this timezone.
          </FieldDescription>
        </Field>
        {formError ? (
          <p className="text-sm text-destructive" role="alert">
            {formError}
          </p>
        ) : null}
        <Button className={PRIMARY} isLoading={redeem.isPending} type="submit">
          {redeem.isPending ? "Setting up…" : "Set up my venue"}
        </Button>
      </FieldGroup>
    </form>
  )
}

export { OnboardForm }
