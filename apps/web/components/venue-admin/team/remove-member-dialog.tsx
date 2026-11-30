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

import { useRemoveTeamMember } from "@/hooks/venue-admin/use-venue-team"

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
      <DialogContent className="site-theme font-workspace sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Remove {member?.name ?? member?.email}?</DialogTitle>
          <DialogDescription>
            They will lose access to this venue straight away. Their account
            and booking history stay as they are.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button
            className="h-9 rounded-lg"
            onClick={onClose}
            type="button"
            variant="outline"
          >
            Keep access
          </Button>
          <Button
            className="h-9 rounded-lg"
            isLoading={remove.isPending}
            onClick={() => {
              if (!member) return
              remove.mutate(member.id, { onSettled: onClose })
            }}
            type="button"
            variant="destructive"
          >
            {remove.isPending ? "Removing…" : "Remove access"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

export { RemoveMemberDialog }
