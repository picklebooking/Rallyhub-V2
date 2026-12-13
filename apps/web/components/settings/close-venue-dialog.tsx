"use client"

import { useIsMutating } from "@tanstack/react-query"
import { zodResolver } from "@hookform/resolvers/zod"
import { useForm } from "react-hook-form"
import type { VenueCloseCheck } from "@workspace/shared"

import { Button } from "@workspace/ui/components/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@workspace/ui/components/dialog"
import { Input } from "@workspace/ui/components/input"
import { Skeleton } from "@workspace/ui/components/skeleton"
import { cn } from "@workspace/ui/lib/utils"

import {
  DIALOG_BTN_DANGER,
  DIALOG_BTN_OUTLINE,
  DIALOG_CONTENT,
  DIALOG_FIELD,
  DIALOG_FOOTER,
} from "@/components/venue-admin/ui/dialog-styles"
import { FormField } from "@/components/venue-admin/ui"
import {
  closeVenueKey,
  useCloseCheck,
  useCloseVenue,
} from "@/hooks/venue-admin/use-venue-lifecycle"
import {
  closeVenueSchema,
  type CloseVenueValues,
} from "@/lib/validations/close-venue"

type CloseVenueDialogProps = {
  venueId: string
  venueName: string
  open: boolean
  onOpenChange: (open: boolean) => void
}

function blockers(check: VenueCloseCheck): string[] {
  const list: [number, string, string][] = [
    [
      check.upcoming,
      "booking or game not finished yet",
      "bookings or games not finished yet",
    ],
    [check.holds, "unpaid hold still open", "unpaid holds still open"],
    [
      check.awaitingReview,
      "payment waiting for review",
      "payments waiting for review",
    ],
  ]
  return [
    ...(check.paused ? [] : ["Pause online bookings first."]),
    ...list
      .filter(([count]) => count > 0)
      .map(([count, one, many]) => `${count} ${count === 1 ? one : many}`),
  ]
}

function CloseVenueForm({
  venueId,
  venueName,
  onClose,
}: {
  venueId: string
  venueName: string
  onClose: () => void
}): React.JSX.Element {
  const check = useCloseCheck(venueId, true)
  const close = useCloseVenue(venueId)
  const {
    register,
    handleSubmit,
    formState: { isValid },
  } = useForm<CloseVenueValues>({
    resolver: zodResolver(closeVenueSchema(venueName)),
    defaultValues: { confirmName: "" },
    mode: "onChange",
  })
  const canClose = check.data?.canClose === true

  return (
    <form
      className="flex flex-col gap-4"
      noValidate
      onSubmit={handleSubmit((values) =>
        close.mutate(values.confirmName, { onSuccess: onClose })
      )}
    >
      {check.isPending ? (
        <Skeleton className="h-20 w-full rounded-lg" />
      ) : check.isError ? (
        <div className="flex items-center gap-3" role="alert">
          <p className="text-sm text-bad">
            Couldn&apos;t check this venue&apos;s bookings.
          </p>
          <Button
            className="rounded-lg"
            onClick={() => void check.refetch()}
            size="sm"
            type="button"
            variant="outline"
          >
            Try again
          </Button>
        </div>
      ) : canClose ? (
        <FormField
          htmlFor="close-venue-name"
          label={`Type “${venueName}” to confirm`}
        >
          <Input
            autoComplete="off"
            className={DIALOG_FIELD}
            id="close-venue-name"
            {...register("confirmName")}
          />
        </FormField>
      ) : (
        <div className="rounded-lg border border-border bg-surface-2 p-3 text-[13px]">
          <p className="font-semibold">This venue can&apos;t close yet</p>
          <ul className="mt-1 list-disc pl-5 text-muted-foreground">
            {blockers(check.data).map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        </div>
      )}
      <DialogFooter className={DIALOG_FOOTER}>
        <Button
          className={DIALOG_BTN_OUTLINE}
          disabled={close.isPending}
          onClick={onClose}
          type="button"
          variant="outline"
        >
          Keep venue open
        </Button>
        <Button
          className={cn(DIALOG_BTN_DANGER, "hover:border-transparent")}
          disabled={!canClose || !isValid}
          isLoading={close.isPending}
          type="submit"
        >
          Close venue
        </Button>
      </DialogFooter>
    </form>
  )
}

function CloseVenueDialog({
  venueId,
  venueName,
  open,
  onOpenChange,
}: CloseVenueDialogProps): React.JSX.Element {
  // "Keep venue open" must not be offered while the venue is being closed.
  const pending = useIsMutating({ mutationKey: closeVenueKey(venueId) }) > 0
  return (
    <Dialog
      onOpenChange={(next) => (next || !pending) && onOpenChange(next)}
      open={open}
    >
      <DialogContent className={DIALOG_CONTENT}>
        <DialogHeader>
          <DialogTitle className="break-words">Close {venueName}?</DialogTitle>
          <DialogDescription className="text-[13px] leading-relaxed">
            It leaves search and stops taking bookings. Past records are kept.
            You can&apos;t reopen it yourself.
          </DialogDescription>
        </DialogHeader>
        <CloseVenueForm
          onClose={() => onOpenChange(false)}
          venueId={venueId}
          venueName={venueName}
        />
      </DialogContent>
    </Dialog>
  )
}

export { CloseVenueDialog }
