"use client"

import { useRef, useState } from "react"
import { QrCode, Upload } from "lucide-react"

import { Button } from "@workspace/ui/components/button"
import { Skeleton } from "@workspace/ui/components/skeleton"

import { BTN_SM_OUTLINE } from "@/components/venue-admin/payments/button-styles"
import { DisabledToggle } from "@/components/venue-admin/payments/disabled-toggle"
import { MethodFields } from "@/components/venue-admin/payments/method-fields"
import { MethodHeader } from "@/components/venue-admin/payments/method-header"
import { SectionBody, SectionCard } from "@/components/venue-admin/ui"
import {
  usePaymentSettings,
  useUploadQr,
} from "@/hooks/venue-admin/use-venue-admin"
import {
  MAX_RECEIPT_BYTES,
  RECEIPT_IMAGE_TYPES,
} from "@/lib/validations/reservation-proof"

/** The venue's one payment QR: preview and replace are live, account details are not. */
function QrUpload({ venueId }: { venueId: string }): React.JSX.Element {
  const settings = usePaymentSettings(venueId)
  const upload = useUploadQr(venueId)
  const input = useRef<HTMLInputElement>(null)
  const [fileError, setFileError] = useState<string | null>(null)
  const [brokenUrl, setBrokenUrl] = useState<string | null>(null)
  const qrUrl = settings.data?.qrUrl ?? null
  const broken = qrUrl !== null && brokenUrl === qrUrl

  function onPick(file: File | undefined): void {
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
    <SectionCard aria-labelledby="gc-h">
      <MethodHeader
        actions={<DisabledToggle label="Payment QR enabled" />}
        description="Players scan this QR and upload a screenshot."
        icon={<QrCode />}
        id="gc-h"
        title="Payment QR"
        tone="info"
      />
      <SectionBody className="flex flex-wrap items-start gap-6">
        <div className="flex w-[180px] flex-col gap-2.5">
          <div className="grid size-[180px] place-items-center overflow-hidden rounded-xl border border-border bg-surface-2">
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
            ) : settings.isError ? (
              <p className="px-3 text-center text-sm text-bad" role="alert">
                Couldn&apos;t load the QR.
              </p>
            ) : (
              <p className="px-3 text-center text-sm text-muted-foreground">
                {settings.data?.hasQr
                  ? "Preview unavailable. The QR is saved."
                  : "No QR uploaded yet"}
              </p>
            )}
          </div>
          <input
            accept={RECEIPT_IMAGE_TYPES.join(",")}
            aria-label="Payment QR image"
            className="sr-only"
            data-testid="qr-file-input"
            onChange={(event) => onPick(event.target.files?.[0])}
            ref={input}
            tabIndex={-1}
            type="file"
          />
          <Button
            className={BTN_SM_OUTLINE}
            disabled={settings.isPending}
            isLoading={upload.isPending}
            onClick={() => input.current?.click()}
            type="button"
            variant="outline"
          >
            <Upload className="size-[15px]" />
            {upload.isPending
              ? "Uploading…"
              : settings.data?.hasQr
                ? "Replace QR"
                : "Upload QR"}
          </Button>
          <p className="text-xs text-muted-foreground">
            JPEG, PNG or WebP, up to 5 MB.
          </p>
          {fileError ? (
            <p className="text-sm text-bad" role="alert">
              {fileError}
            </p>
          ) : null}
        </div>
        <MethodFields
          hint="Shown under the QR in case a player cannot scan it."
          prefix="qr"
        />
      </SectionBody>
    </SectionCard>
  )
}

export { QrUpload }
