"use client"

import type { VenueTeamMember } from "@workspace/shared"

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
import { useRemoveTeamMember } from "@/hooks/venue-admin/use-venue-team"

/** Footer band: full-bleed, separated from the body by a top border. */

type RemoveMemberDialogProps = {
  venueId: string
  member: VenueTeamMember | null
  onClose: () => void
}

function RemoveMemberDialog({
  venueId,
  member,
  onClose,
}: RemoveMemberDialogProps): React.JSX.Element {
  const remove = useRemoveTeamMember(venueId)

  return (
    <Dialog onOpenChange={(open) => !open && onClose()} open={member !== null}>
      <DialogContent className={DIALOG_CONTENT}>
        <DialogHeader>
          <DialogTitle className="break-words">
            Remove {member?.name ?? member?.email}?
          </DialogTitle>
          <DialogDescription className="text-[13px] leading-relaxed">
            They will lose access to this venue straight away. Their account and
            booking history stay as they are.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter className={DIALOG_FOOTER}>
          <Button
            className={DIALOG_BTN_OUTLINE}
            onClick={onClose}
            type="button"
            variant="outline"
          >
            Keep access
          </Button>
          <Button
            className={cn(DIALOG_BTN_DANGER, "hover:border-transparent")}
            isLoading={remove.isPending}
            onClick={() => {
              if (!member) return
              remove.mutate(member.id, { onSettled: onClose })
            }}
            type="button"
          >
            {remove.isPending ? "Removing…" : "Remove access"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

export { RemoveMemberDialog }
