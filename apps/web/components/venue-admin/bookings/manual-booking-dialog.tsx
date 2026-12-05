"use client"

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@workspace/ui/components/dialog"

import { DIALOG_CONTENT } from "@/components/venue-admin/ui/dialog-styles"

import {
  ManualBookingForm,
  type ManualBookingCourt,
  type ManualBookingDefaults,
} from "./manual-booking-form"

type ManualBookingDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  venueId: string
  timezone: string
  courts: readonly ManualBookingCourt[]
  defaults?: ManualBookingDefaults
}

/** Record a walk-in or phone booking. The form remounts every time the dialog opens. */
function ManualBookingDialog({
  open,
  onOpenChange,
  venueId,
  timezone,
  courts,
  defaults,
}: ManualBookingDialogProps): React.JSX.Element {
  return (
    <Dialog onOpenChange={onOpenChange} open={open}>
      <DialogContent className={DIALOG_CONTENT}>
        <DialogHeader>
          <DialogTitle>Add a booking</DialogTitle>
          <DialogDescription>
            For walk-ins and phone bookings. It is confirmed right away and
            blocks the court like any other booking.
          </DialogDescription>
        </DialogHeader>
        {open ? (
          <ManualBookingForm
            courts={courts}
            defaults={defaults}
            onDone={() => onOpenChange(false)}
            timezone={timezone}
            venueId={venueId}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  )
}

export { ManualBookingDialog }
