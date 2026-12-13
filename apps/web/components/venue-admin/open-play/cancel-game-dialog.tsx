"use client"

import type { VenueOpenPlayGame } from "@workspace/shared"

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
import { useCancelVenueGame } from "@/hooks/venue-admin/use-venue-open-play"

function CancelGameDialog({
  venueId,
  game,
  onClose,
}: {
  venueId: string
  game: VenueOpenPlayGame | null
  onClose: () => void
}): React.JSX.Element {
  const cancel = useCancelVenueGame(venueId)

  return (
    <Dialog
      onOpenChange={(open) => !open && !cancel.isPending && onClose()}
      open={game !== null}>
      <DialogContent className={DIALOG_CONTENT}>
        <DialogHeader>
          <DialogTitle>Cancel this game?</DialogTitle>
          <DialogDescription className="text-[13px] leading-relaxed">
            {game?.isVenueHosted
              ? "Players who joined are emailed, and the court is freed for other bookings."
              : "Players who joined are emailed. The booker keeps the court, and their payment is not changed."}
          </DialogDescription>
        </DialogHeader>
        <DialogFooter className={DIALOG_FOOTER}>
          <Button
            className={DIALOG_BTN_OUTLINE}
            disabled={cancel.isPending}
            onClick={onClose}
            type="button"
            variant="outline"
          >
            Keep game
          </Button>
          <Button
            className={cn(DIALOG_BTN_DANGER, "hover:border-transparent")}
            isLoading={cancel.isPending}
            onClick={() => {
              if (!game) return
              cancel.mutate(game.bookingId, { onSettled: onClose })
            }}
            type="button"
          >
            Cancel game
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

export { CancelGameDialog }
