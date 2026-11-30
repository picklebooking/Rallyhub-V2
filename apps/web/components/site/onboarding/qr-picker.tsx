"use client"

import { useEffect, useRef } from "react"
import { RiQrCodeLine, RiUploadLine } from "@remixicon/react"
import { useFormContext, useWatch } from "react-hook-form"

import { Button } from "@workspace/ui/components/button"
import { FieldError } from "@workspace/ui/components/field"

import { RECEIPT_IMAGE_TYPES } from "@/lib/validations/reservation-proof"
import { qrFileProblem, type OnboardValues } from "@/lib/validations/onboard"

/**
 * Optional payment QR, kept in the form and uploaded only after the venue is
 * created. Same type and size rules as the payment settings upload.
 */
function QrPicker() {
  const form = useFormContext<OnboardValues>()
  const input = useRef<HTMLInputElement>(null)
  const file = useWatch({ control: form.control, name: "payment.qrFile" })
  const error = form.formState.errors.payment?.qrFile
  const setFile = (next: File | null) =>
    form.setValue("payment.qrFile", next, { shouldDirty: true })
  const image = useRef<HTMLImageElement>(null)

  // The object URL is an external resource: create it in the effect, hand it
  // to the <img> directly and revoke it in the cleanup. Strict Mode's extra
  // run just makes a fresh URL, so the preview never points at a revoked one.
  useEffect(() => {
    const node = image.current
    if (!file || !node) return
    const url = URL.createObjectURL(file)
    node.src = url
    return () => {
      node.removeAttribute("src")
      URL.revokeObjectURL(url)
    }
  }, [file])

  function onPick(picked: File | undefined) {
    if (picked) {
      const problem = qrFileProblem(picked)
      if (problem) {
        form.setError("payment.qrFile", { message: problem })
      } else {
        form.clearErrors("payment.qrFile")
        setFile(picked)
      }
    }
    // Allow picking the same file again after an error or removal.
    if (input.current) input.current.value = ""
  }

  return (
    <div className="flex flex-col gap-4 border-t border-border pt-4 sm:flex-row sm:items-center">
      <div className="flex size-24 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-border bg-surface-soft">
        {file ? (
          // Local object URL preview, set by the effect; next/image adds nothing here.
          // eslint-disable-next-line @next/next/no-img-element
          <img
            alt="Selected payment QR code"
            className="size-full object-contain"
            ref={image}
          />
        ) : (
          <RiQrCodeLine
            aria-hidden="true"
            className="size-9 text-muted-foreground"
          />
        )}
      </div>
      <div className="flex min-w-0 flex-col gap-2">
        <p className="text-sm font-semibold">
          Payment QR{" "}
          <span className="font-normal text-muted-foreground">(optional)</span>
        </p>
        <p className="text-sm text-muted-foreground" id="onboard-qr-hint">
          JPEG, PNG or WebP, up to 5 MB. You can also add it later in payment
          settings.
        </p>
        <input
          accept={RECEIPT_IMAGE_TYPES.join(",")}
          aria-label="Payment QR image"
          className="sr-only"
          onChange={(event) => onPick(event.target.files?.[0])}
          ref={input}
          tabIndex={-1}
          type="file"
        />
        <div className="flex flex-wrap items-center gap-2">
          <Button
            aria-describedby="onboard-qr-hint"
            className="min-h-10 rounded-full px-4"
            onClick={() => input.current?.click()}
            type="button"
            variant="outline"
          >
            <RiUploadLine data-icon="inline-start" />
            {file ? "Replace image" : "Choose QR image"}
          </Button>
          {file ? (
            <Button
              className="min-h-10 rounded-full px-4"
              onClick={() => setFile(null)}
              type="button"
              variant="ghost"
            >
              Remove
            </Button>
          ) : null}
        </div>
        {file ? (
          <p className="truncate text-xs text-muted-foreground">{file.name}</p>
        ) : null}
        <FieldError errors={[error]} />
      </div>
    </div>
  )
}

export { QrPicker }
