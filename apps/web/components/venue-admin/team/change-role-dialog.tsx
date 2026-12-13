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

import {
  DIALOG_BTN,
  DIALOG_BTN_OUTLINE,
  DIALOG_CONTENT,
  DIALOG_FOOTER,
} from "@/components/venue-admin/ui/dialog-styles"
import { useChangeTeamRole } from "@/hooks/venue-admin/use-venue-team"

function ChangeRoleDialog({
  venueId,
  venueName,
  member,
  onClose,
}: {
  venueId: string
  venueName: string
  member: VenueTeamMember | null
  onClose: () => void
}): React.JSX.Element {
  const change = useChangeTeamRole(venueId)
  const promoting = member?.role === "STAFF"
  const name = member?.isYou ? "yourself" : (member?.name ?? member?.email)
  const they = member?.isYou ? "You" : "They"

  return (
    <Dialog
      onOpenChange={(open) => !open && !change.isPending && onClose()}
      open={member !== null}>
      <DialogContent className={DIALOG_CONTENT}>
        <DialogHeader>
          <DialogTitle className="break-words">
            Make {name} {promoting ? "an owner" : "staff"}?
          </DialogTitle>
          <DialogDescription className="text-[13px] leading-relaxed">
            {promoting
              ? `${they} get every venue in this business, the team and payments, and can remove other owners.`
              : `${they} keep ${venueName} only, and lose every other venue, team management and owner settings.`}
          </DialogDescription>
        </DialogHeader>
        <DialogFooter className={DIALOG_FOOTER}>
          <Button
            className={DIALOG_BTN_OUTLINE}
            disabled={change.isPending}
            onClick={onClose}
            type="button"
            variant="outline"
          >
            Cancel
          </Button>
          <Button
            className={DIALOG_BTN}
            isLoading={change.isPending}
            onClick={() => {
              if (!member) return
              change.mutate(
                { memberId: member.id, role: promoting ? "OWNER" : "STAFF" },
                { onSettled: onClose }
              )
            }}
            type="button"
          >
            {promoting ? "Make owner" : "Make staff"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

export { ChangeRoleDialog }
