"use client"

import type { VenueClosure } from "@workspace/shared"

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@workspace/ui/components/dialog"

import type { CourtOption } from "./calendar-toolbar"
import { ClosureForm } from "./closure-form"

type ClosureDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  venueId: string
  timezone: string
  courts: readonly CourtOption[]
  /** Prefilled date for a new closure. */
  defaultDate: string
  /** When set, the dialog edits this closure. */
  closure: VenueClosure | null
}

/** Create or edit a closure; the form remounts each time the dialog opens. */
function ClosureDialog({
  open,
  onOpenChange,
  venueId,
  timezone,
  courts,
  defaultDate,
  closure,
}: ClosureDialogProps): React.JSX.Element {
  return (
    <Dialog onOpenChange={onOpenChange} open={open}>
      <DialogContent className="site-theme font-workspace max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{closure ? "Edit closure" : "Block court"}</DialogTitle>
          <DialogDescription>
            Closed courts can’t be booked. Existing bookings in the window must
            be resolved first.
          </DialogDescription>
        </DialogHeader>
        <ClosureForm
          closure={closure}
          courts={courts}
          defaultDate={defaultDate}
          onDone={() => onOpenChange(false)}
          timezone={timezone}
          venueId={venueId}
        />
      </DialogContent>
    </Dialog>
  )
}

export { ClosureDialog }
