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

import { FormField } from "@/components/venue-admin/ui"
import {
  COURT_NAME_MAX,
  courtNameSchema,
  type CourtNameValues,
} from "@/lib/validations/court"

const CONTENT = "site-theme font-workspace sm:max-w-md"
const BTN = "h-9 rounded-lg"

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
      <DialogContent className={CONTENT}>
        <form
          className="flex flex-col gap-4"
          noValidate
          onSubmit={handleSubmit((values) => {
            if (court) onSave(court.id, values.name)
          })}
        >
          <DialogHeader>
            <DialogTitle>Rename court</DialogTitle>
            <DialogDescription>
              Players see this name when they book.
            </DialogDescription>
          </DialogHeader>
          <FormField
            error={errors.name?.message}
            htmlFor="rename-court-name"
            label="Court name"
          >
            <Input
              className="h-[38px] rounded-lg"
              id="rename-court-name"
              maxLength={COURT_NAME_MAX}
              {...register("name")}
            />
          </FormField>
          <DialogFooter>
            <Button
              className={BTN}
              onClick={onClose}
              type="button"
              variant="outline"
            >
              Cancel
            </Button>
            <Button
              className={BTN}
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
      <DialogContent className={CONTENT}>
        <DialogHeader>
          <DialogTitle>Delete {court?.name}?</DialogTitle>
          <DialogDescription>
            A court with booking history can&apos;t be deleted. Set it to
            Inactive instead to keep the history.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button
            className={BTN}
            onClick={onClose}
            type="button"
            variant="outline"
          >
            Keep court
          </Button>
          <Button
            className={BTN}
            isLoading={pending}
            onClick={() => court && onConfirm(court.id)}
            type="button"
            variant="destructive"
          >
            {pending ? "Deleting…" : "Delete court"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

export { DeleteCourtDialog, RenameCourtDialog }
