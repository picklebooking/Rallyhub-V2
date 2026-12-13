"use client"

import type { OwnerInviteSummary } from "@workspace/shared"

import { Button } from "@workspace/ui/components/button"

import { BTN_OUTLINE, BTN_SM } from "@/components/venue-admin/overview/button-styles"
import {
  SectionHeader,
  StatusChip,
  TableCard,
  TD_CLASS,
  TH_CLASS,
  TR_CLASS,
} from "@/components/venue-admin/ui"
import {
  businessLabel,
  INVITE_STATUS,
  inviteDateTime,
  inviteRef,
} from "@/lib/platform/owner-invites"

const dateLabel = (value: string): string =>
  new Date(value).toLocaleDateString("en-PH", {
    month: "short",
    day: "numeric",
    year: "numeric",
  })

const HEADINGS = ["For", "Status", "Created", "Expiry", "Business"]

type InviteTableProps = {
  invites: OwnerInviteSummary[]
  onCreate: () => void
  onRevoke: (invite: OwnerInviteSummary) => void
}

function InviteRow({
  invite,
  onRevoke,
}: {
  invite: OwnerInviteSummary
  onRevoke: InviteTableProps["onRevoke"]
}): React.JSX.Element {
  const status = INVITE_STATUS[invite.status]
  const name = invite.email ?? "Anyone with the link"
  const redeemedAt = invite.status === "REDEEMED" ? invite.redeemedAt : null

  return (
    <tr className={TR_CLASS}>
      <td className={`${TD_CLASS} max-w-72 break-words`}>
        <div className="font-medium">{name}</div>
        <div className="text-[12.5px] text-muted-foreground">
          {invite.note ?? "No note"} · {inviteRef(invite.id)}
        </div>
      </td>
      <td className={TD_CLASS}>
        <StatusChip tone={status.tone}>{status.label}</StatusChip>
      </td>
      <td className={TD_CLASS}>
        <div className="font-medium whitespace-nowrap">
          {inviteDateTime(invite.createdAt)}
        </div>
        <div className="text-[12.5px] text-muted-foreground">
          by {invite.createdBy.name}
        </div>
      </td>
      <td className={TD_CLASS}>
        <div className="font-medium whitespace-nowrap">
          {dateLabel(redeemedAt ?? invite.expiresAt)}
        </div>
        <div className="text-[12.5px] text-muted-foreground">
          {redeemedAt
            ? "redeemed"
            : invite.status === "EXPIRED"
              ? "expired"
              : "expires"}
        </div>
      </td>
      <td className={TD_CLASS}>{businessLabel(invite)}</td>
      <td className={`${TD_CLASS} text-right`}>
        {invite.status === "UNUSED" ? (
          <Button
            aria-label={`Revoke invite for ${name}`}
            className={BTN_SM}
            onClick={() => onRevoke(invite)}
            variant="outline"
          >
            Revoke
          </Button>
        ) : null}
      </td>
    </tr>
  )
}

function InviteTable({
  invites,
  onCreate,
  onRevoke,
}: InviteTableProps): React.JSX.Element {
  return (
    <TableCard
      header={<SectionHeader description="Newest first" title="All invites" />}
      label="Owner invites"
    >
      {invites.length ? (
        <table className="w-full min-w-[780px] border-separate border-spacing-0">
          <thead>
            <tr>
              {HEADINGS.map((heading) => (
                <th className={TH_CLASS} key={heading} scope="col">
                  {heading}
                </th>
              ))}
              {/* relative keeps the hidden label inside the table's scroll box */}
              <th className={`${TH_CLASS} relative`} scope="col">
                <span className="sr-only">Actions</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {invites.map((invite) => (
              <InviteRow invite={invite} key={invite.id} onRevoke={onRevoke} />
            ))}
          </tbody>
        </table>
      ) : (
        <div className="grid justify-items-center gap-3 px-5 py-10 text-center">
          <p className="text-muted-foreground">No invites yet.</p>
          <Button className={BTN_OUTLINE} onClick={onCreate} variant="outline">
            Create invite
          </Button>
        </div>
      )}
    </TableCard>
  )
}

export { InviteTable }
