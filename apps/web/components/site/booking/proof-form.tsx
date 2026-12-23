"use client"
import { useEffect, useRef, useState, type DragEvent } from "react"
import { useForm, useWatch } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { CheckIcon, ImageIcon, UploadIcon } from "lucide-react"
import { toast } from "sonner"
import type { ReservationResponse } from "@workspace/shared"
import { Button } from "@workspace/ui/components/button"
import { Input } from "@workspace/ui/components/input"
import { Label } from "@workspace/ui/components/label"
import { Separator } from "@workspace/ui/components/separator"
import { cn } from "@workspace/ui/lib/utils"
import {
  useAttachProof,
  useProofUploadUrl,
  useUploadFile,
} from "@/hooks/reservations/use-reservation-mutations"
import { getApiErrorMessage } from "@/lib/api/api-error"
import { receiptField } from "@/lib/booking/reservation-view"
import {
  RECEIPT_IMAGE_TYPES,
  reservationProofSchema,
  type ReservationProofValues,
} from "@/lib/validations/reservation-proof"

function formatBytes(bytes: number): string {
  return bytes < 1024 * 1024
    ? `${Math.max(1, Math.round(bytes / 1024))} KB`
    : `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

function ProofForm({
  reservation,
  onUnsavedChange,
}: {
  reservation: ReservationResponse
  /** Reports whether the form holds input that is not saved yet (or is saving). */
  onUnsavedChange?: (unsaved: boolean) => void
}) {
  const attach = useAttachProof(reservation.reference)
  const uploadUrl = useProofUploadUrl(reservation.reference)
  const upload = useUploadFile()
  const busy = useRef(false)
  const fileInput = useRef<HTMLInputElement>(null)
  const [message, setMessage] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [dragging, setDragging] = useState(false)
  const form = useForm<ReservationProofValues>({
    resolver: zodResolver(reservationProofSchema),
    defaultValues: { referenceNumber: reservation.proof.referenceNumber ?? "" },
  })
  const file = useWatch({ control: form.control, name: "file" })
  const reference = useWatch({ control: form.control, name: "referenceNumber" })
  const unsaved =
    isSaving ||
    !!file ||
    (reference ?? "") !== (reservation.proof.referenceNumber ?? "")
  useEffect(() => {
    onUnsavedChange?.(unsaved)
    return () => onUnsavedChange?.(false)
  }, [unsaved, onUnsavedChange])
  async function submit(values: ReservationProofValues) {
    if (busy.current) return
    busy.current = true
    setIsSaving(true)
    setMessage(null)
    setSuccess(false)
    try {
      let receiptKey: string | undefined
      if (values.file) {
        const contentType = RECEIPT_IMAGE_TYPES.find(
          (type) => type === values.file!.type
        )
        if (!contentType) throw new Error("Choose a JPEG, PNG or WebP image.")
        const signed = await uploadUrl.mutateAsync({
          contentType,
          sizeBytes: values.file.size,
        })
        await upload.mutateAsync({
          uploadUrl: signed.uploadUrl,
          file: values.file,
        })
        receiptKey = signed.key
      }
      await attach.mutateAsync({
        ...(values.referenceNumber
          ? { referenceNumber: values.referenceNumber }
          : {}),
        ...(receiptKey ? { receiptKey } : {}),
      })
      form.reset({ referenceNumber: values.referenceNumber ?? "" })
      if (fileInput.current) fileInput.current.value = ""
      // Once payment is submitted, saving proof removes this form, so confirm in a toast.
      if (reservation.status === "PAYMENT_SUBMITTED")
        toast.success("Payment proof saved.")
      else setSuccess(true)
    } catch (error: unknown) {
      setMessage(
        getApiErrorMessage(
          error,
          error instanceof Error ? error.message : undefined
        )
      )
    } finally {
      busy.current = false
      setIsSaving(false)
    }
  }
  const pending = form.formState.isSubmitting || isSaving
  function chooseFile(next: File | undefined) {
    setSuccess(false)
    form.setValue("file", next, { shouldValidate: true })
  }
  function removeFile() {
    if (fileInput.current) fileInput.current.value = ""
    chooseFile(undefined)
    fileInput.current?.focus()
  }
  function onDrop(event: DragEvent<HTMLElement>) {
    event.preventDefault()
    setDragging(false)
    if (pending) return
    const dropped = event.dataTransfer.files[0]
    if (!dropped) return
    if (fileInput.current) fileInput.current.value = ""
    chooseFile(dropped)
  }
  const saved =
    reservation.proof.referenceNumber || reservation.proof.hasReceipt
  const receipt = receiptField({
    hasFile: !!file,
    hasReceipt: reservation.proof.hasReceipt,
  })
  return (
    <section className="flex flex-col gap-4 rounded-[24px] border border-border bg-card p-5 md:p-6">
      <div className="flex flex-col gap-1">
        <h2 className="font-heading text-lg font-semibold">Payment proof</h2>
        <p className="text-sm text-muted-foreground">
          {saved
            ? [
                reservation.proof.hasReceipt ? "Receipt attached." : "",
                reservation.proof.referenceNumber
                  ? `Reference: ${reservation.proof.referenceNumber}`
                  : "",
              ]
                .filter(Boolean)
                .join(" ")
            : "No proof added yet. A receipt or reference number helps the venue verify your payment."}
        </p>
      </div>
      <form
        className="flex flex-col gap-4"
        noValidate
        onSubmit={(event) => void form.handleSubmit(submit)(event)}
      >
        <div className="flex flex-col gap-2">
          <Label htmlFor="proof-reference">Reference number</Label>
          <Input
            aria-describedby="proof-reference-error"
            aria-invalid={!!form.formState.errors.referenceNumber}
            className="h-12 rounded-xl px-4 text-[15px]"
            disabled={pending}
            id="proof-reference"
            maxLength={64}
            {...form.register("referenceNumber")}
          />
          <p className="text-sm text-destructive" id="proof-reference-error">
            {form.formState.errors.referenceNumber?.message}
          </p>
        </div>
        <div
          aria-hidden="true"
          className="flex items-center gap-3 text-sm text-muted-foreground"
        >
          <Separator className="flex-1" />
          or
          <Separator className="flex-1" />
        </div>
        <div className="flex flex-col gap-2">
          <Input
            accept={RECEIPT_IMAGE_TYPES.join(",")}
            aria-describedby="proof-file-help proof-file-error"
            aria-invalid={!!form.formState.errors.file}
            className="peer sr-only"
            disabled={pending}
            id="proof-file"
            type="file"
            name="file"
            ref={fileInput}
            onChange={(event) => chooseFile(event.target.files?.[0])}
          />
          {receipt === "picked" && file ? (
            <div
              key="picked"
              className="rh-rise flex items-center gap-3 rounded-2xl bg-blue-soft p-3 text-blue-soft-foreground peer-focus-visible:ring-3 peer-focus-visible:ring-ring/50"
              onDragOver={(event) => event.preventDefault()}
              onDrop={onDrop}
            >
              <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-ball text-ball-foreground">
                <ImageIcon aria-hidden="true" className="size-5" />
              </span>
              <div className="flex min-w-0 flex-1 flex-col">
                <span className="truncate text-sm font-semibold">
                  {file.name}
                </span>
                <span className="text-xs">
                  {formatBytes(file.size)} · Ready to send
                </span>
              </div>
              <Label className="sr-only" htmlFor="proof-file">
                Change receipt image
              </Label>
              <Button
                className="min-h-11 rounded-full px-4"
                disabled={pending}
                onClick={removeFile}
                type="button"
                variant="outline"
              >
                Remove
              </Button>
            </div>
          ) : receipt === "attached" ? (
            // Keyed so Replace is not reused as Remove, which would keep focus on it.
            <div
              key="attached"
              className="flex items-center gap-3 rounded-2xl bg-blue-soft p-3 text-blue-soft-foreground peer-focus-visible:ring-3 peer-focus-visible:ring-ring/50"
              onDragOver={(event) => event.preventDefault()}
              onDrop={onDrop}
            >
              <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-ball text-ball-foreground">
                <CheckIcon aria-hidden="true" className="size-5" />
              </span>
              <div className="flex min-w-0 flex-1 flex-col">
                <span className="truncate text-sm font-semibold">
                  Receipt attached
                </span>
                <span className="text-xs">Saved with your booking</span>
              </div>
              <Label className="sr-only" htmlFor="proof-file">
                Replace receipt image
              </Label>
              <Button
                className="min-h-11 rounded-full px-4"
                disabled={pending}
                onClick={() => {
                  // Focus returns here after the file dialog, as this button may be gone.
                  fileInput.current?.focus()
                  fileInput.current?.click()
                }}
                type="button"
                variant="outline"
              >
                Replace
              </Button>
            </div>
          ) : (
            <Label
              className={cn(
                "flex min-h-24 cursor-pointer flex-col items-center justify-center gap-1.5 rounded-2xl border-[1.5px] border-dashed px-4 py-5 text-center transition-colors peer-focus-visible:ring-3 peer-focus-visible:ring-ring/50 peer-disabled:cursor-not-allowed peer-disabled:opacity-60",
                dragging
                  ? "border-primary bg-blue-soft text-blue-soft-foreground"
                  : "border-border hover:border-primary hover:bg-muted"
              )}
              htmlFor="proof-file"
              onDragLeave={() => setDragging(false)}
              onDragOver={(event) => {
                event.preventDefault()
                if (!pending) setDragging(true)
              }}
              onDrop={onDrop}
            >
              <UploadIcon aria-hidden="true" className="size-6" />
              <span className="text-sm font-semibold">
                Upload receipt screenshot
              </span>
              <span className="sr-only">(optional if you add a reference)</span>
            </Label>
          )}
          <p className="text-xs text-muted-foreground" id="proof-file-help">
            JPEG, PNG or WebP, up to 5 MB. Optional if you add a reference.
          </p>
          <p className="text-sm text-destructive" id="proof-file-error">
            {form.formState.errors.file?.message}
          </p>
        </div>
        {message ? (
          <p className="text-sm text-destructive" role="alert">
            {message}
          </p>
        ) : null}
        {success ? (
          <p className="text-sm text-muted-foreground" role="status">
            Payment proof saved.
          </p>
        ) : null}
        <Button
          className="min-h-11 self-start rounded-full px-5"
          disabled={pending || (!!saved && !unsaved)}
          isLoading={pending}
          loadingText="Saving proof…"
          type="submit"
          variant="outline"
        >
          Save proof
        </Button>
      </form>
    </section>
  )
}
export { ProofForm }
