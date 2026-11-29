"use client"

import { useRef, useState } from "react"
import { RiUploadLine } from "@remixicon/react"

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
  usePaymentSettings,
  useUploadQr,
} from "@/hooks/venue-admin/use-venue-admin"
import {
  MAX_RECEIPT_BYTES,
  RECEIPT_IMAGE_TYPES,
} from "@/lib/validations/reservation-proof"

function QrUpload({ venueId }: { venueId: string }) {
  const settings = usePaymentSettings(venueId)
  const upload = useUploadQr(venueId)
  const input = useRef<HTMLInputElement>(null)
  const [fileError, setFileError] = useState<string | null>(null)
  const [brokenUrl, setBrokenUrl] = useState<string | null>(null)
  const qrUrl = settings.data?.qrUrl ?? null
  const broken = qrUrl !== null && brokenUrl === qrUrl

  function onPick(file: File | undefined) {
    if (!file) return
    if (!(RECEIPT_IMAGE_TYPES as readonly string[]).includes(file.type)) {
      setFileError("Choose a JPEG, PNG or WebP image.")
    } else if (file.size === 0 || file.size > MAX_RECEIPT_BYTES) {
      setFileError("Choose an image up to 5 MB.")
    } else {
      setFileError(null)
      upload.mutate(file)
    }
    // Allow picking the same file again after an error.
    if (input.current) input.current.value = ""
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Payment QR code</CardTitle>
        <CardDescription>
          The bank or e-wallet QR players scan to pay. Replace it any time; new
          reservations show the latest one.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4 sm:flex-row sm:items-start">
        <div className="bg-muted flex aspect-square w-44 shrink-0 items-center justify-center overflow-hidden rounded-xl border">
          {settings.isPending ? (
            <Skeleton className="size-full" />
          ) : qrUrl && !broken ? (
            // Signed, short-lived URL from R2: a plain img avoids image-host config.
            // eslint-disable-next-line @next/next/no-img-element
            <img
              alt="Current payment QR code"
              className="size-full object-contain"
              onError={() => setBrokenUrl(qrUrl)}
              src={qrUrl}
            />
          ) : (
            <p className="text-muted-foreground px-3 text-center text-sm">
              {settings.data?.hasQr
                ? "Preview unavailable. The QR is saved."
                : "No QR uploaded yet"}
            </p>
          )}
        </div>
        <div className="flex flex-col gap-2">
          <input
            accept={RECEIPT_IMAGE_TYPES.join(",")}
            className="sr-only"
            data-testid="qr-file-input"
            onChange={(event) => onPick(event.target.files?.[0])}
            ref={input}
            type="file"
          />
          <Button
            disabled={upload.isPending}
            onClick={() => input.current?.click()}
            type="button"
            variant="outline"
          >
            <RiUploadLine data-icon="inline-start" />
            {upload.isPending
              ? "Uploading…"
              : settings.data?.hasQr
                ? "Replace QR code"
                : "Upload QR code"}
          </Button>
          <p className="text-muted-foreground text-xs">
            JPEG, PNG or WebP, up to 5 MB.
          </p>
          {fileError ? (
            <p className="text-destructive text-sm" role="alert">
              {fileError}
            </p>
          ) : null}
        </div>
      </CardContent>
    </Card>
  )
}

export { QrUpload }
