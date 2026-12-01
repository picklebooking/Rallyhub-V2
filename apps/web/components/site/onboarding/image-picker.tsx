"use client"

import { useEffect, useRef } from "react"
import { ImageIcon, UploadIcon } from "lucide-react"
import { useFormContext, useWatch } from "react-hook-form"

import { Button } from "@workspace/ui/components/button"
import { FieldError } from "@workspace/ui/components/field"
import { cn } from "@workspace/ui/lib/utils"

import { RECEIPT_IMAGE_TYPES } from "@/lib/validations/reservation-proof"
import { imageFileProblem, type OnboardValues } from "@/lib/validations/onboard"

type ImageField = "details.logoFile" | "details.coverFile"

/**
 * Optional venue image kept in the form and uploaded only after the venue
 * exists (the upload routes need a venue id). Same rules as the QR picker.
 */
function ImagePicker({
  name,
  label,
  hint,
  chooseLabel,
  shape,
}: {
  name: ImageField
  label: string
  hint: string
  chooseLabel: string
  shape: "square" | "wide"
}) {
  const form = useFormContext<OnboardValues>()
  const input = useRef<HTMLInputElement>(null)
  const image = useRef<HTMLImageElement>(null)
  const file = useWatch({ control: form.control, name })
  const key = name.split(".")[1] as "logoFile" | "coverFile"
  const error = form.formState.errors.details?.[key]
  const hintId = `onboard-${key}-hint`

  // Same object-URL handling as QrPicker: create in the effect, revoke in cleanup.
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
      const problem = imageFileProblem(picked)
      if (problem) form.setError(name, { message: problem })
      else {
        form.clearErrors(name)
        form.setValue(name, picked, { shouldDirty: true })
      }
    }
    if (input.current) input.current.value = ""
  }

  return (
    <div className="grid gap-2">
      <p className="text-sm font-semibold">
        {label}{" "}
        <span className="font-normal text-muted-foreground">(optional)</span>
      </p>
      <div
        className={cn(
          "flex gap-4",
          shape === "square"
            ? "items-center"
            : "flex-col sm:flex-row sm:items-center"
        )}
      >
        <div
          className={cn(
            "flex shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-border bg-surface-soft",
            shape === "square" ? "size-20" : "h-28 w-full sm:w-48"
          )}
        >
          {file ? (
            // Local object URL preview set by the effect; next/image adds nothing here.
            // eslint-disable-next-line @next/next/no-img-element
            <img
              alt={`Selected ${label.toLowerCase()}`}
              className="size-full object-cover"
              ref={image}
            />
          ) : (
            <ImageIcon aria-hidden className="size-7 text-muted-foreground" />
          )}
        </div>
        <div className="flex min-w-0 flex-col items-start gap-2">
          <input
            accept={RECEIPT_IMAGE_TYPES.join(",")}
            aria-label={label}
            className="sr-only"
            onChange={(event) => onPick(event.target.files?.[0])}
            ref={input}
            tabIndex={-1}
            type="file"
          />
          <div className="flex flex-wrap items-center gap-2">
            <Button
              aria-describedby={hintId}
              className="min-h-10 rounded-full px-4"
              onClick={() => input.current?.click()}
              type="button"
              variant="outline"
            >
              <UploadIcon data-icon="inline-start" />
              {file ? "Replace image" : chooseLabel}
            </Button>
            {file ? (
              <Button
                className="min-h-10 rounded-full px-4"
                onClick={() => form.setValue(name, null, { shouldDirty: true })}
                type="button"
                variant="ghost"
              >
                Remove
              </Button>
            ) : null}
          </div>
          <p className="text-[12.5px] text-muted-foreground" id={hintId}>
            {hint}
          </p>
          {file ? (
            <p className="max-w-full truncate text-xs text-muted-foreground">
              {file.name}
            </p>
          ) : null}
        </div>
      </div>
      <FieldError errors={[error]} />
    </div>
  )
}

export { ImagePicker }
