"use client"

import { useRef, useState } from "react"
import { Image as ImageIcon, Plus } from "lucide-react"

import { Button } from "@workspace/ui/components/button"
import { Skeleton } from "@workspace/ui/components/skeleton"
import { cn } from "@workspace/ui/lib/utils"

import {
  ComingSoon,
  SectionBody,
  SectionCard,
  SectionHeader,
  StatusChip,
} from "@/components/venue-admin/ui"
import {
  useChangeVenueImage,
  useVenueImages,
} from "@/hooks/venue-admin/use-venue-settings"
import type { VenueImageKind } from "@/lib/api/venue-admin"

const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"]
const MAX_BYTES = 5 * 1024 * 1024

type ImageTileProps = {
  venueId: string
  kind: VenueImageKind
  url: string | null
}

function ImageTile({ venueId, kind, url }: ImageTileProps): React.JSX.Element {
  const input = useRef<HTMLInputElement>(null)
  const change = useChangeVenueImage(venueId, kind)
  const [error, setError] = useState<string | null>(null)
  const [broken, setBroken] = useState(false)
  const isCover = kind === "cover"
  const title = isCover ? "Cover photo" : "Venue logo"

  function pick(file: File | undefined): void {
    if (!file) return
    if (!IMAGE_TYPES.includes(file.type))
      setError("Choose a JPEG, PNG or WebP image.")
    else if (file.size === 0 || file.size > MAX_BYTES)
      setError("Choose an image up to 5 MB.")
    else {
      setError(null)
      change.mutate(file)
    }
    if (input.current) input.current.value = ""
  }

  return (
    <div className={cn("flex flex-col gap-2", isCover && "col-span-2")}>
      <div
        className={cn(
          "relative flex items-end overflow-hidden rounded-[10px] border border-border p-2.5",
          isCover
            ? "aspect-[2/1] bg-gradient-to-br from-primary-soft to-info-soft"
            : "aspect-square items-center justify-center bg-surface-2"
        )}
      >
        {url && !broken ? (
          // Signed R2 links and development upload links use different hosts.
          // eslint-disable-next-line @next/next/no-img-element
          <img
            alt={title}
            className={cn(
              "absolute inset-0 size-full",
              isCover ? "object-cover" : "object-contain p-3"
            )}
            onError={() => setBroken(true)}
            src={url}
          />
        ) : !isCover ? (
          <ImageIcon aria-hidden="true" className="size-[22px] text-muted-foreground" />
        ) : null}
        {isCover ? (
          <StatusChip className="relative bg-card text-primary-soft-foreground" noDot tone="primary">
            Cover
          </StatusChip>
        ) : null}
      </div>
      <div className="flex items-center gap-1">
        <input
          accept={IMAGE_TYPES.join(",")}
          aria-label={`Choose ${title.toLowerCase()}`}
          className="sr-only"
          onChange={(event) => pick(event.target.files?.[0])}
          ref={input}
          type="file"
        />
        <Button
          className="h-[30px] rounded-lg"
          disabled={change.isPending}
          onClick={() => input.current?.click()}
          size="sm"
          type="button"
          variant="outline"
        >
          {url ? `Replace ${isCover ? "cover" : "logo"}` : `Upload ${isCover ? "cover" : "logo"}`}
        </Button>
        {url ? (
          <Button
            className="h-[30px] rounded-lg"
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
      {change.isPending ? (
        <p className="text-xs text-muted-foreground" role="status">
          Updating image…
        </p>
      ) : null}
      {error ? (
        <p className="text-xs text-bad" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  )
}

function AddPhotoTile(): React.JSX.Element {
  return (
    <ComingSoon block className="rounded-xl">
      <button
        aria-disabled="true"
        className="flex aspect-square w-full flex-col items-center justify-center gap-1.5 rounded-xl border-[1.5px] border-dashed border-border bg-surface-2 font-medium text-muted-foreground opacity-80"
        disabled
        type="button"
      >
        <Plus aria-hidden="true" className="size-[22px]" />
        Add photo
      </button>
    </ComingSoon>
  )
}

function PhotosCard({ venueId }: { venueId: string }): React.JSX.Element {
  const images = useVenueImages(venueId)
  return (
    <SectionCard aria-labelledby="ph-h" id="photos">
      <SectionHeader
        description="Your cover photo and logo. JPEG, PNG or WebP up to 5 MB."
        id="ph-h"
        title="Photos"
      />
      <SectionBody>
        {images.isPending ? (
          <Skeleton className="aspect-[2/1] w-full max-w-md" />
        ) : images.isError ? (
          <div className="flex items-center gap-3" role="alert">
            <p className="text-sm text-bad">Couldn&apos;t load venue photos.</p>
            <Button
              className="rounded-lg"
              onClick={() => void images.refetch()}
              size="sm"
              type="button"
              variant="outline"
            >
              Try again
            </Button>
          </div>
        ) : (
          <div className="grid grid-cols-[repeat(auto-fill,minmax(150px,1fr))] gap-3.5">
            <ImageTile
              key={`cover-${images.data.cover}`}
              kind="cover"
              url={images.data.cover}
              venueId={venueId}
            />
            <ImageTile
              key={`logo-${images.data.logo}`}
              kind="logo"
              url={images.data.logo}
              venueId={venueId}
            />
            <AddPhotoTile />
          </div>
        )}
      </SectionBody>
    </SectionCard>
  )
}

export { PhotosCard }
