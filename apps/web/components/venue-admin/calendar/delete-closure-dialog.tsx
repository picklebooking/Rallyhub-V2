"use client"

import { useState } from "react"
import type { VenueClosure } from "@workspace/shared"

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

import {
  DIALOG_BTN_DANGER,
  DIALOG_BTN_OUTLINE,
  DIALOG_CONTENT,
  DIALOG_FOOTER,
} from "@/components/venue-admin/ui/dialog-styles"
import { useDeleteVenueClosure } from "@/hooks/venue-admin/use-venue-closures"
import { getApiErrorMessage } from "@/lib/api/api-error"

type DeleteClosureDialogProps = {
  venueId: string
  closure: VenueClosure | null
  /** What the closure is called in the list, e.g. "Court 3 · Resurfacing". */
  label: string
  onClose: () => void
}

function DeleteClosureDialog({
  venueId,
  closure,
  label,
  onClose,
}: DeleteClosureDialogProps): React.JSX.Element {
  const remove = useDeleteVenueClosure(venueId)
  const [error, setError] = useState<string | null>(null)

  const confirm = async (): Promise<void> => {
    if (!closure) return
    setError(null)
    try {
      await remove.mutateAsync(closure.id)
      onClose()
    } catch (err: unknown) {
      setError(getApiErrorMessage(err, "Couldn’t remove this closure."))
    }
  }

  return (
    <Dialog
      onOpenChange={(open) => {
        if (!open) {
          setError(null)
          onClose()
        }
      }}
      open={closure !== null}
    >
      <DialogContent className={cn(DIALOG_CONTENT, "sm:max-w-md")}>
        <DialogHeader>
          <DialogTitle>Remove this closure?</DialogTitle>
          <DialogDescription>
            {label} will open for booking again.
          </DialogDescription>
        </DialogHeader>
        {error ? (
          <p
            className="rounded-lg border border-bad/30 bg-bad-soft px-4 py-3 text-[13px] text-bad"
            role="alert"
          >
            {error}
          </p>
        ) : null}
        <DialogFooter className={DIALOG_FOOTER}>
          <Button
            className={DIALOG_BTN_OUTLINE}
            onClick={onClose}
            type="button"
            variant="outline"
          >
            Keep closure
          </Button>
          <Button
            className={cn(DIALOG_BTN_DANGER, "hover:border-transparent")}
            disabled={remove.isPending}
            onClick={() => void confirm()}
            type="button"
          >
            {remove.isPending ? "Removing…" : "Remove closure"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

export { DeleteClosureDialog }
