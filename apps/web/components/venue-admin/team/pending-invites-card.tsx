"use client"

import { useState } from "react"
import type {
  CreateTeamInviteResponse,
  TeamInviteSummary,
} from "@workspace/shared"

import { Button } from "@workspace/ui/components/button"

import { InviteLinkDialog } from "@/components/venue-admin/team/invite-link-dialog"
import {
  SectionBody,
  SectionCard,
  SectionHeader,
  StatusChip,
} from "@/components/venue-admin/ui"
import {
  useResendInvite,
  useRevokeInvite,
  useTeamInvites,
} from "@/hooks/venue-admin/use-venue-team"

function InviteRow({
  invite,
  busy,
  onResend,
  onRevoke,
}: {
  invite: TeamInviteSummary
  busy: boolean
  onResend: () => void
  onRevoke: () => void
}): React.JSX.Element {
  return (
    <li className="flex flex-wrap items-center gap-3 border-t border-border py-3 first:border-t-0">
      <div className="min-w-0 flex-1">
        <b className="block truncate font-semibold">{invite.email}</b>
        <span className="text-[12.5px] text-muted-foreground">
          {invite.role === "OWNER"
            ? "Owner, whole business"
            : "Staff, this venue"}
        </span>
      </div>
      <StatusChip tone={invite.expired ? "warn" : "neutral"}>
        {invite.expired ? "Expired" : "Waiting"}
      </StatusChip>
      <Button
        className="h-[30px] rounded-lg"
        disabled={busy}
        onClick={onResend}
        size="sm"
        type="button"
        variant="outline"
      >
        Resend
      </Button>
      <Button
        aria-label={`Revoke invite for ${invite.email}`}
        className="h-[30px] rounded-lg"
        disabled={busy}
        onClick={onRevoke}
        size="sm"
        type="button"
        variant="outline"
      >
        Revoke
      </Button>
    </li>
  )
}

/** Invites not yet accepted. Hidden when there are none. */
function PendingInvitesCard({
  venueId,
}: {
  venueId: string
}): React.JSX.Element | null {
  const invites = useTeamInvites(venueId, true)
  const resend = useResendInvite(venueId)
  const revoke = useRevokeInvite(venueId)
  const [result, setResult] = useState<CreateTeamInviteResponse | null>(null)
  const list = invites.data?.invites ?? []
  const busy = resend.isPending || revoke.isPending

  if (!invites.isError && list.length === 0 && result === null) return null

  return (
    <SectionCard aria-labelledby="pending-h">
      <SectionHeader id="pending-h" title="Pending invites" />
      <SectionBody>
        {invites.isError ? (
          <div className="flex flex-wrap items-center gap-3" role="alert">
            <p className="text-muted-foreground">
              Couldn&apos;t load pending invites.
            </p>
            <Button
              className="h-9 rounded-lg"
              onClick={() => void invites.refetch()}
              type="button"
              variant="outline"
            >
              Try again
            </Button>
          </div>
        ) : (
          <ul>
            {list.map((invite) => (
              <InviteRow
                busy={busy}
                invite={invite}
                key={invite.id}
                onResend={() =>
                  resend.mutate(invite.id, { onSuccess: setResult })
                }
                onRevoke={() => revoke.mutate(invite.id)}
              />
            ))}
          </ul>
        )}
      </SectionBody>
      <InviteLinkDialog
        onClose={() => {
          setResult(null)
          resend.reset()
        }}
        result={result}
      />
    </SectionCard>
  )
}

export { PendingInvitesCard }
