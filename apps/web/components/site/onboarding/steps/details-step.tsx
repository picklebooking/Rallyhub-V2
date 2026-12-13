"use client"

import { useState } from "react"
import dynamic from "next/dynamic"
import { CrosshairIcon, LinkIcon, MapPinIcon } from "lucide-react"
import { useFormContext, useWatch } from "react-hook-form"

import { Button } from "@workspace/ui/components/button"
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "@workspace/ui/components/field"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@workspace/ui/components/input-group"
import { Skeleton } from "@workspace/ui/components/skeleton"
import { Textarea } from "@workspace/ui/components/textarea"

import { ImagePicker } from "@/components/site/onboarding/image-picker"
import { ListingStrengthRail } from "@/components/site/onboarding/listing-rail"
import {
  Rise,
  StepGrid,
  StepIntro,
} from "@/components/site/onboarding/step-parts"
import { MAX_DESCRIPTION, type OnboardValues } from "@/lib/validations/onboard"

// Leaflet reads `window` on import, so the map never renders on the server.
const LocationMap = dynamic(
  () =>
    import("@/components/site/onboarding/location-map").then(
      (module) => module.LocationMap
    ),
  { ssr: false, loading: () => <Skeleton className="h-72 rounded-2xl" /> }
)

const GROUP_CLASS = "h-12 rounded-2xl border-input bg-background"

/** Six decimals is about a tenth of a metre, which is all a map pin needs. */
const round = (value: number) => Math.round(value * 1e6) / 1e6

function LocationPin() {
  const form = useFormContext<OnboardValues>()
  const [latitude, longitude] = useWatch({
    control: form.control,
    name: ["details.latitude", "details.longitude"],
  })
  const [busy, setBusy] = useState(false)
  const [problem, setProblem] = useState<string | null>(null)
  const pinned = latitude !== null && longitude !== null

  function setPin(nextLatitude: number, nextLongitude: number) {
    form.setValue("details.latitude", round(nextLatitude), {
      shouldDirty: true,
    })
    form.setValue("details.longitude", round(nextLongitude), {
      shouldDirty: true,
    })
  }

  function locate() {
    if (!("geolocation" in navigator)) {
      setProblem("Your browser can't share its location.")
      return
    }
    setBusy(true)
    setProblem(null)
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setPin(coords.latitude, coords.longitude)
        setBusy(false)
      },
      () => {
        setProblem("We couldn't get your location. You can skip this for now.")
        setBusy(false)
      },
      { enableHighAccuracy: true, timeout: 10_000 }
    )
  }

  function clear() {
    form.setValue("details.latitude", null, { shouldDirty: true })
    form.setValue("details.longitude", null, { shouldDirty: true })
  }

  return (
    <div className="grid gap-2">
      <p className="text-sm font-semibold">
        Pin your exact entrance{" "}
        <span className="font-normal text-muted-foreground">(optional)</span>
      </p>
      <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-input px-4 py-3">
        <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-secondary text-secondary-foreground">
          <MapPinIcon aria-hidden className="size-5" />
        </span>
        <div className="min-w-0 flex-1 text-sm" aria-live="polite">
          {pinned ? (
            <>
              <p className="font-semibold">Pin set</p>
              <p className="text-muted-foreground tabular-nums">
                {latitude.toFixed(5)}, {longitude.toFixed(5)}
              </p>
            </>
          ) : (
            <p className="text-muted-foreground">
              Click the map to drop a pin, drag it to adjust, or use your device
              location if you are at the venue.
            </p>
          )}
        </div>
        <div className="flex gap-2">
          <Button
            className="min-h-10 rounded-full px-4"
            isLoading={busy}
            loadingText="Locating…"
            onClick={locate}
            type="button"
            variant="outline"
          >
            <CrosshairIcon data-icon="inline-start" />
            {pinned ? "Update pin" : "Use my location"}
          </Button>
          {pinned ? (
            <Button
              className="min-h-10 rounded-full px-4"
              onClick={clear}
              type="button"
              variant="ghost"
            >
              Remove
            </Button>
          ) : null}
        </div>
      </div>
      {problem ? (
        <p className="text-sm text-destructive" role="alert">
          {problem}
        </p>
      ) : null}
      <LocationMap
        onChange={setPin}
        pin={pinned ? { latitude, longitude } : null}
      />
    </div>
  )
}

function DetailsStep() {
  const form = useFormContext<OnboardValues>()
  const errors = form.formState.errors.details
  const description = useWatch({
    control: form.control,
    name: "details.description",
  })

  return (
    <>
      <StepIntro step="details" />
      <StepGrid rail={<ListingStrengthRail />}>
        <Rise className="grid gap-5 rounded-2xl border border-border p-4 sm:p-5">
          <div>
            <h2 className="font-heading text-lg font-semibold">Branding</h2>
            <p className="text-sm text-muted-foreground">
              Your logo and the photo players see first.
            </p>
          </div>
          <ImagePicker
            chooseLabel="Upload logo"
            hint="Square image, JPEG, PNG or WebP, up to 5 MB."
            label="Club logo"
            name="details.logoFile"
            shape="square"
          />
          <ImagePicker
            chooseLabel="Upload cover photo"
            hint="A wide photo of your courts. JPEG, PNG or WebP, up to 5 MB."
            label="Cover photo"
            name="details.coverFile"
            shape="wide"
          />
          <Field data-invalid={!!errors?.description}>
            <FieldLabel htmlFor="onboard-description">
              Description{" "}
              <span className="font-normal text-muted-foreground">
                (optional)
              </span>
            </FieldLabel>
            <Textarea
              aria-invalid={!!errors?.description}
              className="rounded-2xl border-input bg-background px-4 py-3 text-base"
              id="onboard-description"
              placeholder="Tell players about your club and what makes it special"
              rows={4}
              {...form.register("details.description")}
            />
            <FieldDescription>
              {description.length} of {MAX_DESCRIPTION} characters
            </FieldDescription>
            <FieldError errors={[errors?.description]} />
          </Field>
        </Rise>

        <Rise className="grid gap-5 rounded-2xl border border-border p-4 sm:p-5">
          <div>
            <h2 className="font-heading text-lg font-semibold">
              Location and contact
            </h2>
            <p className="text-sm text-muted-foreground">
              Players use this to find and reach you.
            </p>
          </div>
          <Field data-invalid={!!errors?.address}>
            <FieldLabel htmlFor="onboard-address">Street address</FieldLabel>
            <InputGroup className={GROUP_CLASS}>
              <InputGroupAddon className="pl-4">
                <MapPinIcon aria-hidden />
              </InputGroupAddon>
              <InputGroupInput
                aria-invalid={!!errors?.address}
                autoComplete="street-address"
                className="h-full text-base"
                id="onboard-address"
                {...form.register("details.address")}
              />
            </InputGroup>
            <FieldError errors={[errors?.address]} />
          </Field>
          <LocationPin />
          <div className="grid gap-4 sm:grid-cols-2">
            <Field data-invalid={!!errors?.facebookUrl}>
              <FieldLabel htmlFor="onboard-facebook">
                Facebook{" "}
                <span className="font-normal text-muted-foreground">
                  (optional)
                </span>
              </FieldLabel>
              <InputGroup className={GROUP_CLASS}>
                <InputGroupAddon className="pl-4">
                  <LinkIcon aria-hidden />
                </InputGroupAddon>
                <InputGroupInput
                  aria-invalid={!!errors?.facebookUrl}
                  autoCapitalize="none"
                  className="h-full text-base"
                  id="onboard-facebook"
                  placeholder="facebook.com/yourclub"
                  spellCheck={false}
                  {...form.register("details.facebookUrl")}
                />
              </InputGroup>
              <FieldError errors={[errors?.facebookUrl]} />
            </Field>
            <Field data-invalid={!!errors?.instagramUrl}>
              <FieldLabel htmlFor="onboard-instagram">
                Instagram{" "}
                <span className="font-normal text-muted-foreground">
                  (optional)
                </span>
              </FieldLabel>
              <InputGroup className={GROUP_CLASS}>
                <InputGroupAddon className="pl-4">
                  <LinkIcon aria-hidden />
                </InputGroupAddon>
                <InputGroupInput
                  aria-invalid={!!errors?.instagramUrl}
                  autoCapitalize="none"
                  className="h-full text-base"
                  id="onboard-instagram"
                  placeholder="instagram.com/yourclub"
                  spellCheck={false}
                  {...form.register("details.instagramUrl")}
                />
              </InputGroup>
              <FieldError errors={[errors?.instagramUrl]} />
            </Field>
          </div>
        </Rise>
      </StepGrid>
    </>
  )
}

export { DetailsStep }
