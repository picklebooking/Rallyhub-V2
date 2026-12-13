"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { useQueryClient } from "@tanstack/react-query"
import {
  CircleCheckIcon,
  CircleXIcon,
  ClockIcon,
  HourglassIcon,
  PlusIcon,
} from "lucide-react"
import type { OwnerInviteSummary } from "@workspace/shared"

import { Button } from "@workspace/ui/components/button"
import { Skeleton } from "@workspace/ui/components/skeleton"

import { CreateInviteDialog } from "@/components/platform/create-invite-dialog"
import { InviteTable } from "@/components/platform/invite-table"
import { RevokeInviteDialog } from "@/components/platform/revoke-invite-dialog"
import { BTN, BTN_OUTLINE } from "@/components/venue-admin/overview/button-styles"
import {
  PageHeader,
  SectionCard,
  StatCard,
  StatGrid,
} from "@/components/venue-admin/ui"
import { useOwnerInvites } from "@/hooks/platform/use-owner-invites"
import { inviteErrorStatus } from "@/lib/api/owner-invites"
import { inviteCounts, inviteFailure } from "@/lib/platform/owner-invites"

type AccessLoss = "signed-out" | "forbidden"

function OwnerInvitesPage({ userId }: { userId: string }): React.JSX.Element {
  const router = useRouter()
  const queryClient = useQueryClient()
  const [lost, setLost] = useState<AccessLoss | null>(null)
  const [creating, setCreating] = useState(false)
  const [revoking, setRevoking] = useState<OwnerInviteSummary | null>(null)
  const invites = useOwnerInvites(userId, lost === null)

  // Latched during render: TanStack keeps old rows after a failed refetch, and
  // they must not be painted once access is gone.
  if (lost === null && invites.error) {
    const failure = inviteFailure(inviteErrorStatus(invites.error))
    if (failure === "signed-out" || failure === "forbidden") setLost(failure)
  }

  useEffect(() => {
    if (lost === null) return
    queryClient.removeQueries({ queryKey: ["platform"] })
    void queryClient.invalidateQueries({ queryKey: ["platform-access"] })
    if (lost === "signed-out") router.replace("/sign-in")
  }, [lost, queryClient, router])

  if (lost === "signed-out") return <></>
  if (lost === "forbidden") {
    return (
      <SectionCard className="px-5 py-8 text-center" role="alert">
        This account no longer has platform admin access.
      </SectionCard>
    )
  }

  const rows = invites.data?.invites
  const counts = rows ? inviteCounts(rows) : null
  const refresh = (): void => {
    void invites.refetch()
  }

  return (
    <>
      <PageHeader
        actions={
          <Button className={BTN} onClick={() => setCreating(true)}>
            <PlusIcon aria-hidden="true" />
            Create invite
          </Button>
        }
        description="Invite a venue owner and track each link."
        eyebrow="Platform"
        title="Owner invites"
      />

      {counts ? (
        <StatGrid label="Invite summary">
          <StatCard
            footnote="Not used yet"
            icon={<ClockIcon />}
            label="Waiting"
            tone="info"
            value={counts.UNUSED}
          />
          <StatCard
            footnote="Became a business"
            icon={<CircleCheckIcon />}
            label="Used"
            tone="ok"
            value={counts.REDEEMED}
          />
          <StatCard
            footnote="Ran out of time"
            icon={<HourglassIcon />}
            label="Expired"
            tone="surface"
            value={counts.EXPIRED}
          />
          <StatCard
            footnote="Cancelled by an admin"
            icon={<CircleXIcon />}
            label="Revoked"
            tone="bad"
            value={counts.REVOKED}
          />
        </StatGrid>
      ) : null}

      {invites.isError ? (
        <SectionCard
          className="flex flex-wrap items-center justify-between gap-3 px-5 py-4"
          role="alert"
        >
          <span>
            {rows
              ? "Couldn’t refresh. This list may be out of date."
              : "Couldn’t load the invites."}
          </span>
          <Button className={BTN_OUTLINE} onClick={refresh} variant="outline">
            Try again
          </Button>
        </SectionCard>
      ) : null}

      {rows ? (
        <InviteTable
          invites={rows}
          onCreate={() => setCreating(true)}
          onRevoke={setRevoking}
        />
      ) : invites.isError ? null : (
        <SectionCard aria-label="Loading invites" className="grid gap-3 p-5">
          <Skeleton className="h-9" />
          <Skeleton className="h-9" />
          <Skeleton className="h-9" />
        </SectionCard>
      )}

      <CreateInviteDialog
        onAccessLost={setLost}
        onChanged={refresh}
        onClose={() => setCreating(false)}
        open={creating}
      />
      <RevokeInviteDialog
        invite={revoking}
        onAccessLost={setLost}
        onChanged={refresh}
        onClose={() => setRevoking(null)}
      />
    </>
  )
}

export { OwnerInvitesPage }
export type { AccessLoss }
