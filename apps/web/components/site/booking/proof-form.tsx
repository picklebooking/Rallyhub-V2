"use client"
import { useRef, useState } from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import type { ReservationResponse } from "@workspace/shared"
import { Button } from "@workspace/ui/components/button"
import { Input } from "@workspace/ui/components/input"
import { Label } from "@workspace/ui/components/label"
import {
  useAttachProof,
  useProofUploadUrl,
  useUploadFile,
} from "@/hooks/reservations/use-reservation-mutations"
import { getApiErrorMessage } from "@/lib/api/api-error"
import {
  RECEIPT_IMAGE_TYPES,
  reservationProofSchema,
  type ReservationProofValues,
} from "@/lib/validations/reservation-proof"
function ProofForm({ reservation }: { reservation: ReservationResponse }) {
  const attach = useAttachProof(reservation.reference)
  const uploadUrl = useProofUploadUrl(reservation.reference)
  const upload = useUploadFile()
  const busy = useRef(false)
  const fileInput = useRef<HTMLInputElement>(null)
  const [message, setMessage] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const form = useForm<ReservationProofValues>({
    resolver: zodResolver(reservationProofSchema),
    defaultValues: { referenceNumber: reservation.proof.referenceNumber ?? "" },
  })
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
      setSuccess(true)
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
  return (
    <section className="flex flex-col gap-4 border-t border-border pt-6">
      <h2 className="font-heading text-xl font-semibold">Add payment proof</h2>
      {!reservation.proof.referenceNumber && !reservation.proof.hasReceipt ? (
        <p className="text-sm text-muted-foreground">
          No proof added yet. A receipt or reference number helps the venue
          verify your payment.
        </p>
      ) : (
        <p className="text-sm text-muted-foreground">
          {reservation.proof.hasReceipt ? "Receipt attached. " : ""}
          {reservation.proof.referenceNumber
            ? `Reference: ${reservation.proof.referenceNumber}`
            : ""}
        </p>
      )}
      <form
        className="flex max-w-lg flex-col gap-4"
        noValidate
        onSubmit={(event) => void form.handleSubmit(submit)(event)}
      >
        <div className="flex flex-col gap-2">
          <Label htmlFor="proof-reference">Reference number</Label>
          <Input
            aria-describedby="proof-reference-error"
            aria-invalid={!!form.formState.errors.referenceNumber}
            disabled={pending}
            id="proof-reference"
            maxLength={64}
            {...form.register("referenceNumber")}
          />
          <p className="text-sm text-destructive" id="proof-reference-error">
            {form.formState.errors.referenceNumber?.message}
          </p>
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="proof-file">
            Receipt image (optional if you add a reference)
          </Label>
          <Input
            accept={RECEIPT_IMAGE_TYPES.join(",")}
            aria-describedby="proof-file-help proof-file-error"
            aria-invalid={!!form.formState.errors.file}
            disabled={pending}
            id="proof-file"
            type="file"
            name="file"
            ref={fileInput}
            onChange={(event) =>
              form.setValue("file", event.target.files?.[0], {
                shouldValidate: true,
              })
            }
          />
          <p className="text-xs text-muted-foreground" id="proof-file-help">
            JPEG, PNG or WebP, up to 5 MB.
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
          className="min-h-11 self-start rounded-full"
          disabled={pending}
          isLoading={pending}
          loadingText="Saving proof…"
          type="submit"
        >
          Save proof
        </Button>
      </form>
    </section>
  )
}
export { ProofForm }
