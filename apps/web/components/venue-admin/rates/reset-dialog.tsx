"use client"

import { useState } from "react"

import { Button } from "@workspace/ui/components/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@workspace/ui/components/dialog"

type ResetDialogProps = {
  /** Resolves true when the reset worked, so the dialog can close. */
  onConfirm: () => Promise<boolean>
  isPending: boolean
}

/** "Reset to default" with a confirmation, since it replaces saved hours and rules. */
function ResetDialog({
  onConfirm,
  isPending,
}: ResetDialogProps): React.JSX.Element {
  const [open, setOpen] = useState(false)

  return (
    <>
      <Button
        className="h-[30px] rounded-[7px] px-2.5 text-xs font-medium"
        disabled={isPending}
        onClick={() => setOpen(true)}
        type="button"
        variant="outline"
      >
        Reset to default
      </Button>
      <Dialog onOpenChange={setOpen} open={open}>
        <DialogContent className="site-theme font-workspace">
          <DialogHeader>
            <DialogTitle>Reset hours and booking rules?</DialogTitle>
            <DialogDescription>
              Opening hours and booking rules go back to the RallyHub defaults.
              Your rates are not affected.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              onClick={() => setOpen(false)}
              type="button"
              variant="outline"
            >
              Keep my settings
            </Button>
            <Button
              isLoading={isPending}
              onClick={() =>
                void onConfirm().then((done) => {
                  if (done) setOpen(false)
                })
              }
              type="button"
            >
              Reset to default
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}

export { ResetDialog }
