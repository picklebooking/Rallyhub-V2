"use client"

import { useRef, useState } from "react"
import { zodResolver } from "@hookform/resolvers/zod"
import { Controller, useForm } from "react-hook-form"
import type { CreateOwnerInviteResponse } from "@workspace/shared"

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
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@workspace/ui/components/select"
import { cn } from "@workspace/ui/lib/utils"

import type { AccessLoss } from "@/components/platform/owner-invites-page"
import { FormField } from "@/components/venue-admin/ui"
import {
  DIALOG_BTN,
  DIALOG_BTN_OUTLINE,
  DIALOG_CONTENT,
  DIALOG_FIELD,
  DIALOG_FOOTER,
} from "@/components/venue-admin/ui/dialog-styles"
import { createOwnerInvite, inviteErrorStatus } from "@/lib/api/owner-invites"
import { inviteFailure, inviteLink } from "@/lib/platform/owner-invites"
import {
  EXPIRY_DAYS,
  ownerInviteDefaults,
  ownerInviteSchema,
  toCreateInviteRequest,
  type OwnerInviteValues,
} from "@/lib/validations/owner-invite"

const UNCERTAIN_MESSAGE =
  "The invite may have been created. Look for a new waiting invite you made just now with this email and note, and revoke only that one. If you can’t tell which it is, check with whoever created it before revoking anything."

type CreateInviteBodyProps = {
  /** Fills the form, e.g. from a venue's request. */
  prefill?: Partial<OwnerInviteValues>
  onBusyChange: (busy: boolean) => void
  onClose: () => void
  onChanged: () => void
  onAccessLost: (kind: AccessLoss) => void
}

/**
 * Mounted only while the dialog is open, so the token in its state is dropped on
 * close. Nothing here goes into a cache, the console or browser storage.
 */
function CreateInviteBody({
  prefill,
  onBusyChange,
  onClose,
  onChanged,
  onAccessLost,
}: CreateInviteBodyProps): React.JSX.Element {
  const [result, setResult] = useState<CreateOwnerInviteResponse | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [copied, setCopied] = useState<"yes" | "failed" | null>(null)
  const inFlight = useRef(false)
  const form = useForm<OwnerInviteValues>({
    resolver: zodResolver(ownerInviteSchema),
    defaultValues: { ...ownerInviteDefaults, ...prefill },
  })
  const { errors, isSubmitting } = form.formState

  const submit = async (values: OwnerInviteValues): Promise<void> => {
    if (inFlight.current) return
    inFlight.current = true
    onBusyChange(true)
    setNotice(null)
    try {
      setResult(await createOwnerInvite(toCreateInviteRequest(values)))
      onChanged()
    } catch (error: unknown) {
      const failure = inviteFailure(inviteErrorStatus(error))
      if (failure === "signed-out" || failure === "forbidden") {
        onAccessLost(failure)
      } else if (failure === "uncertain") {
        setNotice(UNCERTAIN_MESSAGE)
        onChanged()
      } else {
        setNotice(
          error instanceof Error ? error.message : "Couldn’t create the invite."
        )
      }
    } finally {
      inFlight.current = false
      onBusyChange(false)
    }
  }

  if (result) {
    const link = inviteLink(window.location.origin, result.path)
    const copy = async (): Promise<void> => {
      try {
        await navigator.clipboard.writeText(link)
        setCopied("yes")
      } catch {
        setCopied("failed")
      }
    }

    return (
      <>
        <DialogHeader>
          <DialogTitle>Invite created</DialogTitle>
          <DialogDescription className="font-medium text-bad">
            Copy it now. This link can’t be shown again.
          </DialogDescription>
        </DialogHeader>
        <div className="flex gap-2">
          <Input
            aria-label="Invite link"
            className={cn(DIALOG_FIELD, "min-w-0 flex-1")}
            onFocus={(event) => event.currentTarget.select()}
            readOnly
            value={link}
          />
          <Button
            className={DIALOG_BTN}
            onClick={() => void copy()}
            type="button"
          >
            {copied === "yes" ? "Copied" : "Copy link"}
          </Button>
        </div>
        {copied === "failed" ? (
          <p className="text-[13px] text-bad" role="alert">
            Couldn’t copy. Select the link and copy it by hand.
          </p>
        ) : null}
        <p className="text-[12.5px] text-muted-foreground">
          Expires{" "}
          {new Date(result.expiresAt).toLocaleDateString("en-PH", {
            month: "short",
            day: "numeric",
            year: "numeric",
          })}
          . Send it to the venue owner yourself.
        </p>
        <DialogFooter className={DIALOG_FOOTER}>
          <Button
            className={DIALOG_BTN_OUTLINE}
            onClick={onClose}
            type="button"
            variant="outline"
          >
            Done
          </Button>
        </DialogFooter>
      </>
    )
  }

  return (
    <form
      className="contents"
      noValidate
      onSubmit={(event) => void form.handleSubmit(submit)(event)}
    >
      <DialogHeader>
        <DialogTitle>Create invite</DialogTitle>
        <DialogDescription>
          The link lets one person set up one business.
        </DialogDescription>
      </DialogHeader>
      <FormField
        error={errors.email?.message}
        hint="Leave blank to let anyone with the link use it."
        htmlFor="invite-email"
        label="Email (optional)"
      >
        <Input
          {...form.register("email")}
          autoComplete="off"
          className={DIALOG_FIELD}
          id="invite-email"
          placeholder="owner@example.com"
          type="email"
        />
      </FormField>
      <FormField
        error={errors.note?.message}
        hint="Only admins see this."
        htmlFor="invite-note"
        label="Note (optional)"
      >
        <Input
          {...form.register("note")}
          autoComplete="off"
          className={DIALOG_FIELD}
          id="invite-note"
        />
      </FormField>
      <FormField htmlFor="invite-expiry" label="Expires in">
        <Controller
          control={form.control}
          name="expiresInDays"
          render={({ field }) => (
            <Select onValueChange={field.onChange} value={field.value}>
              <SelectTrigger
                className={cn(DIALOG_FIELD, "w-full")}
                id="invite-expiry"
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="site-theme font-workspace">
                {EXPIRY_DAYS.map((days) => (
                  <SelectItem key={days} value={days}>
                    {days} days
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        />
      </FormField>
      {notice ? (
        <p
          className="rounded-lg border border-bad/30 bg-bad-soft px-4 py-3 text-[13px] text-bad"
          role="alert"
        >
          {notice}
        </p>
      ) : null}
      <DialogFooter className={DIALOG_FOOTER}>
        <Button
          className={DIALOG_BTN_OUTLINE}
          disabled={isSubmitting}
          onClick={onClose}
          type="button"
          variant="outline"
        >
          Cancel
        </Button>
        <Button className={DIALOG_BTN} disabled={isSubmitting} type="submit">
          {isSubmitting ? "Creating…" : "Create invite"}
        </Button>
      </DialogFooter>
    </form>
  )
}

function CreateInviteDialog({
  open,
  onClose,
  ...rest
}: {
  open: boolean
  prefill?: Partial<OwnerInviteValues>
  onClose: () => void
  onChanged: () => void
  onAccessLost: (kind: AccessLoss) => void
}): React.JSX.Element {
  const [busy, setBusy] = useState(false)

  return (
    <Dialog
      onOpenChange={(next) => {
        if (!next && !busy) onClose()
      }}
      open={open}
    >
      <DialogContent
        className={cn(DIALOG_CONTENT, "sm:max-w-md")}
        // A stray click must not throw away a link that cannot be shown again.
        onInteractOutside={(event) => event.preventDefault()}
        showCloseButton={!busy}
      >
        <CreateInviteBody onBusyChange={setBusy} onClose={onClose} {...rest} />
      </DialogContent>
    </Dialog>
  )
}

export { CreateInviteDialog }
