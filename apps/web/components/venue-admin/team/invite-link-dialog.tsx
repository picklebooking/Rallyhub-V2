"use client"

import type { CreateTeamInviteResponse } from "@workspace/shared"
import { toast } from "sonner"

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

import {
  DIALOG_BTN,
  DIALOG_BTN_OUTLINE,
  DIALOG_CONTENT,
  DIALOG_FIELD,
  DIALOG_FOOTER,
} from "@/components/venue-admin/ui/dialog-styles"

/** The link is shown once, right after creating or resending. */
function InviteLinkDialog({
  result,
  onClose,
}: {
  result: CreateTeamInviteResponse | null
  onClose: () => void
}): React.JSX.Element {
  const link =
    result && typeof window !== "undefined"
      ? `${window.location.origin}/team-invite/${result.token}`
      : ""

  async function copy(): Promise<void> {
    try {
      await navigator.clipboard.writeText(link)
      toast.success("Invite link copied")
    } catch {
      toast.error("Couldn’t copy. Select the link and copy it yourself.")
    }
  }

  return (
    <Dialog onOpenChange={(open) => !open && onClose()} open={result !== null}>
      <DialogContent className={DIALOG_CONTENT}>
        <DialogHeader>
          <DialogTitle>Invite ready</DialogTitle>
          <DialogDescription className="text-[13px] leading-relaxed break-words">
            {result?.emailSent
              ? `We emailed it to ${result.invite.email}. You can also copy the link now.`
              : `We couldn’t email ${result?.invite.email ?? "them"}. Copy this link and send it yourself.`}{" "}
            It expires in 7 days and won&apos;t be shown again.
          </DialogDescription>
        </DialogHeader>
        <Input
          aria-label="Invite link"
          className={DIALOG_FIELD}
          onFocus={(event) => event.target.select()}
          readOnly
          value={link}
        />
        <DialogFooter className={DIALOG_FOOTER}>
          <Button
            className={DIALOG_BTN_OUTLINE}
            onClick={onClose}
            type="button"
            variant="outline"
          >
            Done
          </Button>
          <Button
            className={DIALOG_BTN}
            onClick={() => void copy()}
            type="button"
          >
            Copy link
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

export { InviteLinkDialog }
