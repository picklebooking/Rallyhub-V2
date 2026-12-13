"use client"

import { useEffect, useState } from "react"
import { zodResolver } from "@hookform/resolvers/zod"
import { ArrowUpRight } from "lucide-react"
import Link from "next/link"
import { useForm } from "react-hook-form"
import type { VenueResponse } from "@workspace/shared"

import { Button } from "@workspace/ui/components/button"
import { Skeleton } from "@workspace/ui/components/skeleton"

import { BookingWaiverCard } from "@/components/settings/booking-waiver-card"
import { AmenitiesCard } from "@/components/settings/amenities-card"
import { BusinessInfoCard } from "@/components/settings/business-info-card"
import { DangerZoneCard } from "@/components/settings/danger-zone-card"
import { FeaturesCard } from "@/components/settings/features-card"
import { LocationCard } from "@/components/settings/location-card"
import { PhotosCard } from "@/components/settings/photos-card"
import { ProfileCard } from "@/components/settings/profile-card"
import { ProfileStrengthCard } from "@/components/settings/profile-strength-card"
import {
  profileStrength,
  publicVenuePath,
} from "@/components/settings/settings-model"
import { VisibilityCard } from "@/components/settings/visibility-card"
import {
  PageHeader,
  UnderlineTabs,
  type UnderlineTab,
} from "@/components/venue-admin/ui"
import { usePaymentSettings } from "@/hooks/venue-admin/use-venue-admin"
import {
  useSaveVenue,
  useVenueDetail,
} from "@/hooks/venue-admin/use-venue-settings"
import { useVenueTeam } from "@/hooks/venue-admin/use-venue-team"
import {
  venueSettingsSchema,
  type VenueSettingsValues,
} from "@/lib/validations/venue-settings"

type SettingsTab =
  | "profile"
  | "amenities"
  | "photos"
  | "location"
  | "business"
  | "features"
  | "notifications"
  | "danger"

const TABS: readonly UnderlineTab<SettingsTab>[] = [
  { value: "profile", label: "Profile" },
  { value: "amenities", label: "Amenities" },
  { value: "photos", label: "Photos" },
  { value: "location", label: "Location" },
  { value: "business", label: "Business" },
  { value: "features", label: "Features" },
  { value: "notifications", label: "Notifications", disabled: true },
  { value: "danger", label: "Danger zone" },
]

const empty: VenueSettingsValues = {
  name: "",
  amenities: [],
  latitude: null,
  longitude: null,
  description: "",
  address: "",
  city: "",
  phone: "",
  email: "",
  website: "",
}

function toValues(venue: VenueResponse): VenueSettingsValues {
  return {
    name: venue.name,
    amenities: venue.amenities,
    latitude: venue.latitude,
    longitude: venue.longitude,
    description: venue.description ?? "",
    address: venue.address ?? "",
    city: venue.city ?? "",
    phone: venue.phone ?? "",
    email: venue.email ?? "",
    website: venue.website ?? "",
  }
}

const FORM_ID = "venue-settings-form"

function SettingsWorkspace({
  venueId,
}: {
  venueId: string
}): React.JSX.Element {
  const detail = useVenueDetail(venueId)
  const save = useSaveVenue(venueId)
  const payment = usePaymentSettings(venueId)
  // Only owners may manage the team, which is also who may pause or close.
  const isOwner = useVenueTeam(venueId).data?.canManage ?? false
  const [tab, setTab] = useState<SettingsTab>("profile")
  const form = useForm<VenueSettingsValues>({
    resolver: zodResolver(venueSettingsSchema),
    defaultValues: empty,
  })

  useEffect(() => {
    if (detail.data) form.reset(toValues(detail.data))
  }, [detail.data, form])

  function goTo(next: SettingsTab): void {
    setTab(next)
    document
      .getElementById(next)
      ?.scrollIntoView({ behavior: "smooth", block: "start" })
  }

  const venue = detail.data
  const strength = venue
    ? profileStrength({
        venue,
        hasRates: !!payment.data?.hourlyRate,
        hasQr: !!payment.data?.hasQr,
      })
    : null

  return (
    <>
      <PageHeader
        actions={
          <>
            {venue ? (
              <Button asChild className="h-9 rounded-lg" variant="outline">
                <Link href={publicVenuePath(venue.slug)} target="_blank">
                  <ArrowUpRight aria-hidden="true" className="size-[18px]" />
                  Preview public page
                </Link>
              </Button>
            ) : null}
            <Button
              className="h-9 rounded-lg"
              disabled={!venue || !form.formState.isDirty}
              form={FORM_ID}
              isLoading={save.isPending}
              type="submit"
            >
              Save changes
            </Button>
          </>
        }
        description={
          venue
            ? `How ${venue.name} appears to players on RallyHub.`
            : "How your venue appears to players on RallyHub."
        }
        eyebrow="Configuration"
        title="Venue settings"
      />
      <UnderlineTabs
        label="Settings sections"
        onChange={goTo}
        tabs={TABS}
        value={tab}
      />
      {detail.isPending ? (
        <Skeleton className="h-96 w-full rounded-xl" />
      ) : detail.isError || !venue || !strength ? (
        <div className="flex items-center gap-3" role="alert">
          <p className="text-sm text-bad">Couldn&apos;t load venue details.</p>
          <Button
            className="rounded-lg"
            onClick={() => void detail.refetch()}
            size="sm"
            type="button"
            variant="outline"
          >
            Try again
          </Button>
        </div>
      ) : (
        <div className="grid items-start gap-5 min-[901px]:grid-cols-[minmax(0,1fr)_320px]">
          <div className="flex min-w-0 flex-col gap-5">
            <form
              className="flex min-w-0 flex-col gap-5"
              id={FORM_ID}
              noValidate
              onSubmit={form.handleSubmit((values) => save.mutate(values))}
            >
              <ProfileCard form={form} slug={venue.slug} />
              <AmenitiesCard form={form} disabled={save.isPending} />
              <PhotosCard venueId={venueId} />
              <LocationCard form={form} timezone={venue.timezone} />
            </form>
            <BookingWaiverCard />
            <BusinessInfoCard />
            <FeaturesCard venueId={venueId} />
          </div>
          <div className="flex min-w-0 flex-col gap-5">
            <VisibilityCard isOwner={isOwner} venue={venue} />
            <ProfileStrengthCard {...strength} />
            <DangerZoneCard isOwner={isOwner} venue={venue} />
          </div>
        </div>
      )}
    </>
  )
}

export { SettingsWorkspace }
