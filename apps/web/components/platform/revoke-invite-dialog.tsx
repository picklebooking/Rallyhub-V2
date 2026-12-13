"use client"

import { useRef, useState } from "react"
import { toast } from "sonner"
import type { OwnerInviteSummary } from "@workspace/shared"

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

import type { AccessLoss } from "@/components/platform/owner-invites-page"
import {
  DIALOG_BTN_DANGER,
  DIALOG_BTN_OUTLINE,
  DIALOG_CONTENT,
  DIALOG_FOOTER,
} from "@/components/venue-admin/ui/dialog-styles"
import { inviteErrorStatus, revokeOwnerInvite } from "@/lib/api/owner-invites"
import {
  inviteDateTime,
  inviteFailure,
  inviteRef,
} from "@/lib/platform/owner-invites"

type RevokeInviteDialogProps = {
  invite: OwnerInviteSummary | null
  onClose: () => void
  onChanged: () => void
  onAccessLost: (kind: AccessLoss) => void
}

function RevokeInviteDialog({
  invite,
  onClose,
  onChanged,
  onAccessLost,
}: RevokeInviteDialogProps): React.JSX.Element {
  const [pending, setPending] = useState(false)
  // Blocks a second click that lands before the disabled state renders.
  const inFlight = useRef(false)

  const confirm = async (): Promise<void> => {
    if (!invite || inFlight.current) return
    inFlight.current = true
    setPending(true)
    try {
      await revokeOwnerInvite(invite.id)
      toast.success("Invite revoked.")
    } catch (error: unknown) {
      const failure = inviteFailure(inviteErrorStatus(error))
      if (failure === "signed-out" || failure === "forbidden") {
        onAccessLost(failure)
        return
      }
      toast.error(
        failure === "rejected" && error instanceof Error
          ? error.message
          : "Couldn’t confirm the revoke. Check the list."
      )
    } finally {
      inFlight.current = false
      setPending(false)
    }
    onChanged()
    onClose()
  }

  return (
    <Dialog
      onOpenChange={(open) => {
        if (!open && !pending) onClose()
      }}
      open={invite !== null}
    >
      <DialogContent
        className={cn(DIALOG_CONTENT, "sm:max-w-md")}
        showCloseButton={!pending}
      >
        <DialogHeader>
          <DialogTitle>Revoke this invite?</DialogTitle>
          <DialogDescription className="break-words">
            The link for {invite?.email ?? "anyone with it"} will stop working.
            This can’t be undone.
            {invite ? (
              <span className="mt-1 block">
                Invite {inviteRef(invite.id)}, created{" "}
                {inviteDateTime(invite.createdAt)}.
              </span>
            ) : null}
          </DialogDescription>
        </DialogHeader>
        <DialogFooter className={DIALOG_FOOTER}>
          <Button
            className={DIALOG_BTN_OUTLINE}
            disabled={pending}
            onClick={onClose}
            type="button"
            variant="outline"
          >
            Keep it
          </Button>
          <Button
            className={cn(DIALOG_BTN_DANGER, "hover:border-transparent")}
            disabled={pending}
            onClick={() => void confirm()}
            type="button"
          >
            {pending ? "Revoking…" : "Revoke invite"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

export { RevokeInviteDialog }
