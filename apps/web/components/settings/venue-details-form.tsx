"use client"

import { useEffect } from "react"
import { zodResolver } from "@hookform/resolvers/zod"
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
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@workspace/ui/components/field"
import { Input } from "@workspace/ui/components/input"
import { Skeleton } from "@workspace/ui/components/skeleton"
import { Textarea } from "@workspace/ui/components/textarea"
import {
  useSaveVenue,
  useVenueDetail,
} from "@/hooks/venue-admin/use-venue-settings"
import {
  venueSettingsSchema,
  type VenueSettingsValues,
} from "@/lib/validations/venue-settings"

const empty: VenueSettingsValues = {
  name: "",
  description: "",
  address: "",
  city: "",
  phone: "",
  email: "",
  website: "",
}

function VenueDetailsForm({ venueId }: { venueId: string }) {
  const detail = useVenueDetail(venueId)
  const save = useSaveVenue(venueId)
  const form = useForm<VenueSettingsValues>({
    resolver: zodResolver(venueSettingsSchema),
    defaultValues: empty,
  })
  useEffect(() => {
    if (detail.data)
      form.reset({
        name: detail.data.name,
        description: detail.data.description ?? "",
        address: detail.data.address ?? "",
        city: detail.data.city ?? "",
        phone: detail.data.phone ?? "",
        email: detail.data.email ?? "",
        website: detail.data.website ?? "",
      })
  }, [detail.data, form])
  const errors = form.formState.errors

  return (
    <Card className="self-start">
      <CardHeader>
        <CardTitle>Public details</CardTitle>
        <CardDescription>
          Keep your listing accurate so players can find and contact you.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {detail.isPending ? (
          <Skeleton className="h-96 w-full" />
        ) : detail.isError ? (
          <div role="alert" className="flex items-center gap-3">
            <p className="text-sm text-destructive">
              Couldn&apos;t load venue details.
            </p>
            <Button
              onClick={() => void detail.refetch()}
              size="sm"
              variant="outline"
            >
              Try again
            </Button>
          </div>
        ) : (
          <form
            noValidate
            onSubmit={form.handleSubmit((values) => save.mutate(values))}
          >
            <FieldGroup>
              <Field data-invalid={!!errors.name}>
                <FieldLabel htmlFor="venue-name">Venue name</FieldLabel>
                <Input
                  id="venue-name"
                  aria-invalid={!!errors.name}
                  {...form.register("name")}
                />
                <FieldError errors={[errors.name]} />
              </Field>
              <Field data-invalid={!!errors.description}>
                <FieldLabel htmlFor="venue-description">Description</FieldLabel>
                <Textarea
                  id="venue-description"
                  rows={4}
                  aria-invalid={!!errors.description}
                  {...form.register("description")}
                />
                <FieldError errors={[errors.description]} />
              </Field>
              <Field data-invalid={!!errors.address}>
                <FieldLabel htmlFor="venue-address">Street address</FieldLabel>
                <Input
                  id="venue-address"
                  aria-invalid={!!errors.address}
                  {...form.register("address")}
                />
                <FieldError errors={[errors.address]} />
              </Field>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field data-invalid={!!errors.city}>
                  <FieldLabel htmlFor="venue-city">City</FieldLabel>
                  <Input
                    id="venue-city"
                    aria-invalid={!!errors.city}
                    {...form.register("city")}
                  />
                  <FieldError errors={[errors.city]} />
                </Field>
                <Field data-invalid={!!errors.phone}>
                  <FieldLabel htmlFor="venue-phone">Phone</FieldLabel>
                  <Input
                    id="venue-phone"
                    type="tel"
                    aria-invalid={!!errors.phone}
                    {...form.register("phone")}
                  />
                  <FieldError errors={[errors.phone]} />
                </Field>
                <Field data-invalid={!!errors.email}>
                  <FieldLabel htmlFor="venue-email">Contact email</FieldLabel>
                  <Input
                    id="venue-email"
                    type="email"
                    aria-invalid={!!errors.email}
                    {...form.register("email")}
                  />
                  <FieldError errors={[errors.email]} />
                </Field>
                <Field data-invalid={!!errors.website}>
                  <FieldLabel htmlFor="venue-website">Website</FieldLabel>
                  <Input
                    id="venue-website"
                    type="url"
                    placeholder="https://"
                    aria-invalid={!!errors.website}
                    {...form.register("website")}
                  />
                  <FieldError errors={[errors.website]} />
                </Field>
              </div>
              <div className="flex justify-end">
                <Button
                  disabled={!form.formState.isDirty}
                  isLoading={save.isPending}
                  type="submit"
                >
                  Save details
                </Button>
              </div>
            </FieldGroup>
          </form>
        )}
      </CardContent>
    </Card>
  )
}

export { VenueDetailsForm }
