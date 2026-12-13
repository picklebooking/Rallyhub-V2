"use client"

import { useEffect } from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import type { CourtInput, CourtResponse } from "@workspace/shared"

import { Button } from "@workspace/ui/components/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@workspace/ui/components/dialog"
import { cn } from "@workspace/ui/lib/utils"

import { CourtFields } from "@/components/venue-admin/courts/court-fields"
import {
  DIALOG_BTN,
  DIALOG_BTN_DANGER,
  DIALOG_BTN_OUTLINE,
  DIALOG_CONTENT,
  DIALOG_FOOTER,
} from "@/components/venue-admin/ui/dialog-styles"
import {
  courtDefaults,
  courtFormSchema,
  toCourtInput,
  type CourtFormValues,
} from "@/lib/validations/court"

const DESCRIPTION = "text-[13px] leading-relaxed"
/** Footer band: full-bleed, separated from the body by a top border. */
const DANGER = cn(DIALOG_BTN_DANGER, "hover:border-transparent")

type EditCourtDialogProps = {
  court: CourtResponse | null
  pending: boolean
  onSave: (courtId: string, input: CourtInput) => void
  onClose: () => void
}

function EditCourtDialog({
  court,
  pending,
  onSave,
  onClose,
}: EditCourtDialogProps): React.JSX.Element {
  const form = useForm<CourtFormValues>({
    resolver: zodResolver(courtFormSchema),
    defaultValues: courtDefaults(),
  })
  const { reset, handleSubmit, formState } = form
  useEffect(() => {
    reset(courtDefaults(court))
  }, [court, reset])

  return (
    <Dialog onOpenChange={(open) => !open && onClose()} open={court !== null}>
      <DialogContent className={DIALOG_CONTENT}>
        <form
          className="flex flex-col gap-6"
          noValidate
          onSubmit={handleSubmit((values) => {
            if (court) onSave(court.id, toCourtInput(values))
          })}
        >
          <DialogHeader>
            <DialogTitle>Edit court</DialogTitle>
            <DialogDescription className={DESCRIPTION}>
              Players see these details when they book. A new rate applies to
              new bookings only.
            </DialogDescription>
          </DialogHeader>
          <CourtFields form={form} idPrefix="edit-court" />
          <DialogFooter className={DIALOG_FOOTER}>
            <Button
              className={DIALOG_BTN_OUTLINE}
              onClick={onClose}
              type="button"
              variant="outline"
            >
              Cancel
            </Button>
            <Button
              className={DIALOG_BTN}
              disabled={!formState.isDirty}
              isLoading={pending}
              type="submit"
            >
              Save changes
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

type DeleteCourtDialogProps = {
  court: CourtResponse | null
  pending: boolean
  onConfirm: (courtId: string) => void
  onClose: () => void
}

function DeleteCourtDialog({
  court,
  pending,
  onConfirm,
  onClose,
}: DeleteCourtDialogProps): React.JSX.Element {
  return (
    <Dialog onOpenChange={(open) => !open && onClose()} open={court !== null}>
      <DialogContent className={DIALOG_CONTENT}>
        <DialogHeader>
          <DialogTitle className="break-words">
            Delete {court?.name}?
          </DialogTitle>
          <DialogDescription className={DESCRIPTION}>
            A court with booking history can&apos;t be deleted. Set it to
            Inactive instead to keep the history.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter className={DIALOG_FOOTER}>
          <Button
            className={DIALOG_BTN_OUTLINE}
            onClick={onClose}
            type="button"
            variant="outline"
          >
            Keep court
          </Button>
          <Button
            className={DANGER}
            isLoading={pending}
            onClick={() => court && onConfirm(court.id)}
            type="button"
          >
            {pending ? "Deleting…" : "Delete court"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

export { DeleteCourtDialog, EditCourtDialog }
