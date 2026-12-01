"use client"

import dynamic from "next/dynamic"
import { useEffect, useRef, useState } from "react"
import { LocateFixed } from "lucide-react"
import { useWatch, type UseFormReturn } from "react-hook-form"
import { Button } from "@workspace/ui/components/button"
import { Skeleton } from "@workspace/ui/components/skeleton"
import type { VenueSettingsValues } from "@/lib/validations/venue-settings"

const LocationMap = dynamic(
  () =>
    import("@/components/site/onboarding/location-map").then(
      (module) => module.LocationMap
    ),
  {
    ssr: false,
    loading: () => (
      <Skeleton
        aria-label="Loading location map"
        className="h-72 rounded-2xl"
      />
    ),
  }
)

function LocationPinField({
  form,
}: {
  form: UseFormReturn<VenueSettingsValues>
}): React.JSX.Element {
  const [locating, setLocating] = useState(false)
  const [problem, setProblem] = useState<string | null>(null)
  const locationRequest = useRef(0)
  useEffect(
    () => () => {
      locationRequest.current += 1
    },
    []
  )
  const [latitude, longitude] = useWatch({
    control: form.control,
    name: ["latitude", "longitude"],
  })
  const pin =
    latitude !== null &&
    longitude !== null &&
    Number.isFinite(latitude) &&
    Number.isFinite(longitude) &&
    Math.abs(latitude) <= 90 &&
    Math.abs(longitude) <= 180
      ? { latitude, longitude }
      : null

  function setPin(lat: number | null, lng: number | null): void {
    locationRequest.current += 1
    setLocating(false)
    setProblem(null)
    form.setValue("latitude", lat, { shouldDirty: true })
    form.setValue("longitude", lng, { shouldDirty: true })
    void form.trigger(["latitude", "longitude"])
  }

  function locate(): void {
    if (!navigator.geolocation) {
      setProblem(
        "Your browser can't share its location. Click the map to place a pin instead."
      )
      return
    }
    const request = ++locationRequest.current
    setLocating(true)
    setProblem(null)
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        if (request !== locationRequest.current) return
        setPin(coords.latitude, coords.longitude)
      },
      (error) => {
        if (request !== locationRequest.current) return
        setLocating(false)
        setProblem(
          error.code === 1
            ? "Location access was denied. Allow location access in your browser and try again, or click the map to place a pin."
            : "Couldn't get your location. Try again or click the map to place a pin."
        )
      },
      { enableHighAccuracy: true, timeout: 10_000, maximumAge: 0 }
    )
  }

  return (
    <div className="flex min-w-0 flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm font-medium">Map pin</h3>
        <Button
          disabled={latitude === null && longitude === null}
          onClick={() => setPin(null, null)}
          size="sm"
          type="button"
          variant="outline"
        >
          Remove pin
        </Button>
      </div>
      <p className="text-sm text-muted-foreground" id="venue-pin-help">
        If you’re at the venue, use your current location to place the pin. You
        can also click the map or drag the pin to mark the entrance. Save
        changes to update the location players see.
      </p>
      <Button
        className="self-start"
        isLoading={locating}
        loadingText="Locating…"
        onClick={locate}
        type="button"
        variant="outline"
      >
        <LocateFixed aria-hidden="true" className="size-4" />
        Use my location
      </Button>
      {problem ? (
        <p className="text-sm text-destructive" role="alert">
          {problem}
        </p>
      ) : null}
      <LocationMap onChange={setPin} pin={pin} />
      <p className="text-xs text-muted-foreground" role="status">
        {pin
          ? "Pin placed. Adjust it to mark the entrance."
          : "No pin placed. Use your location or choose a point on the map."}
      </p>
      {form.formState.errors.latitude || form.formState.errors.longitude ? (
        <p className="text-sm text-destructive" role="alert">
          Choose a valid location on the map before saving.
        </p>
      ) : null}
    </div>
  )
}

export { LocationPinField }
