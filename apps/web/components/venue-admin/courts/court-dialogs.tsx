"use client"

import { useEffect } from "react"
import { useForm, useWatch } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import type { CourtResponse } from "@workspace/shared"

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
import { cn } from "@workspace/ui/lib/utils"

import { FormField } from "@/components/venue-admin/ui"
import {
  DIALOG_BTN,
  DIALOG_BTN_DANGER,
  DIALOG_BTN_OUTLINE,
  DIALOG_CONTENT,
  DIALOG_FIELD,
  DIALOG_FOOTER,
} from "@/components/venue-admin/ui/dialog-styles"
import {
  COURT_NAME_MAX,
  courtNameSchema,
  type CourtNameValues,
} from "@/lib/validations/court"

const DESCRIPTION = "text-[13px] leading-relaxed"
/** Footer band: full-bleed, separated from the body by a top border. */
const DANGER = cn(DIALOG_BTN_DANGER, "hover:border-transparent")

type RenameCourtDialogProps = {
  court: CourtResponse | null
  pending: boolean
  onSave: (courtId: string, name: string) => void
  onClose: () => void
}

function RenameCourtDialog({
  court,
  pending,
  onSave,
  onClose,
}: RenameCourtDialogProps): React.JSX.Element {
  const {
    register,
    handleSubmit,
    reset,
    control,
    formState: { errors },
  } = useForm<CourtNameValues>({
    resolver: zodResolver(courtNameSchema),
    defaultValues: { name: "" },
  })
  useEffect(() => {
    reset({ name: court?.name ?? "" })
  }, [court, reset])
  const name = useWatch({ control, name: "name" })
  const unchanged = name.trim() === court?.name

  return (
    <Dialog onOpenChange={(open) => !open && onClose()} open={court !== null}>
      <DialogContent className={DIALOG_CONTENT}>
        <form
          className="flex flex-col gap-6"
          noValidate
          onSubmit={handleSubmit((values) => {
            if (court) onSave(court.id, values.name)
          })}
        >
          <DialogHeader>
            <DialogTitle>Rename court</DialogTitle>
            <DialogDescription className={DESCRIPTION}>
              Players see this name when they book.
            </DialogDescription>
          </DialogHeader>
          <FormField
            error={errors.name?.message}
            className="gap-3"
            htmlFor="rename-court-name"
            label="Court name"
          >
            <Input
              className={cn(DIALOG_FIELD, "h-[38px]")}
              id="rename-court-name"
              maxLength={COURT_NAME_MAX}
              {...register("name")}
            />
          </FormField>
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
              disabled={unchanged}
              isLoading={pending}
              type="submit"
            >
              Save name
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

export { DeleteCourtDialog, RenameCourtDialog }
