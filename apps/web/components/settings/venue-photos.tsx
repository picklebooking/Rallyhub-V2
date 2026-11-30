"use client"

import { useRef, useState } from "react"
import { RiImageAddLine } from "@remixicon/react"
import { Button } from "@workspace/ui/components/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/card"
import { Skeleton } from "@workspace/ui/components/skeleton"
import {
  useChangeVenueImage,
  useVenueImages,
} from "@/hooks/venue-admin/use-venue-settings"
import type { VenueImageKind } from "@/lib/api/venue-admin"

const imageTypes = ["image/jpeg", "image/png", "image/webp"]
const maxBytes = 5 * 1024 * 1024

function ImageSlot({
  venueId,
  kind,
  url,
}: {
  venueId: string
  kind: VenueImageKind
  url: string | null
}) {
  const input = useRef<HTMLInputElement>(null)
  const change = useChangeVenueImage(venueId, kind)
  const [error, setError] = useState<string | null>(null)
  const [broken, setBroken] = useState(false)
  const isCover = kind === "cover"
  const title = isCover ? "Cover photo" : "Venue logo"

  function pick(file: File | undefined) {
    if (!file) return
    if (!imageTypes.includes(file.type))
      setError("Choose a JPEG, PNG or WebP image.")
    else if (file.size === 0 || file.size > maxBytes)
      setError("Choose an image up to 5 MB.")
    else {
      setError(null)
      change.mutate(file)
    }
    if (input.current) input.current.value = ""
  }

  return (
    <div className="space-y-3">
      <div
        className={
          isCover
            ? "aspect-[16/9] overflow-hidden rounded-xl bg-surface-soft"
            : "flex aspect-[3/2] items-center justify-center overflow-hidden rounded-xl bg-surface-soft"
        }
      >
        {url && !broken ? (
          // Signed R2 links and development upload links use different hosts.
          // eslint-disable-next-line @next/next/no-img-element
          <img
            alt={title}
            className={
              isCover
                ? "size-full object-cover"
                : "size-full object-contain p-4"
            }
            onError={() => setBroken(true)}
            src={url}
          />
        ) : (
          <div className="flex flex-col items-center gap-2 text-muted-foreground">
            <RiImageAddLine aria-hidden="true" className="size-7" />
            <span className="text-sm">
              {url ? "Preview unavailable" : `No ${title.toLowerCase()} yet`}
            </span>
          </div>
        )}
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-semibold">{title}</h3>
          <p className="text-xs text-muted-foreground">
            {isCover
              ? "Shown on your listing and venue page."
              : "Optional brand image for your venue."}
          </p>
        </div>
        <div className="flex gap-1">
          <input
            aria-label={`Choose ${title.toLowerCase()}`}
            accept={imageTypes.join(",")}
            className="sr-only"
            onChange={(event) => pick(event.target.files?.[0])}
            ref={input}
            type="file"
          />
          <Button
            disabled={change.isPending}
            onClick={() => input.current?.click()}
            size="sm"
            type="button"
            variant="outline"
          >
            {url ? "Replace" : "Upload"}
          </Button>
          {url ? (
            <Button
              disabled={change.isPending}
              onClick={() => change.mutate(null)}
              size="sm"
              type="button"
              variant="ghost"
            >
              Remove
            </Button>
          ) : null}
        </div>
      </div>
      {change.isPending ? (
        <p className="text-sm text-muted-foreground" role="status">
          Updating image…
        </p>
      ) : null}
      {error ? (
        <p className="text-sm text-destructive" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  )
}

function VenuePhotos({ venueId }: { venueId: string }) {
  const images = useVenueImages(venueId)
  return (
    <Card className="self-start">
      <CardHeader>
        <CardTitle>Venue photos</CardTitle>
        <CardDescription>
          Upload JPEG, PNG or WebP images up to 5 MB. Choose clear photos that
          represent your venue.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {images.isPending ? (
          <Skeleton className="aspect-[16/9] w-full" />
        ) : images.isError ? (
          <div role="alert" className="flex items-center gap-3">
            <p className="text-sm text-destructive">
              Couldn&apos;t load venue photos.
            </p>
            <Button
              onClick={() => void images.refetch()}
              size="sm"
              variant="outline"
            >
              Try again
            </Button>
          </div>
        ) : images.data ? (
          <>
            <ImageSlot
              key={`cover-${images.data.cover}`}
              venueId={venueId}
              kind="cover"
              url={images.data.cover}
            />
            <div className="border-t border-border pt-6">
              <ImageSlot
                key={`logo-${images.data.logo}`}
                venueId={venueId}
                kind="logo"
                url={images.data.logo}
              />
            </div>
          </>
        ) : null}
      </CardContent>
    </Card>
  )
}

export { VenuePhotos }
