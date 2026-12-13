"use client"

import { useState } from "react"
import type { VenueTeamMember } from "@workspace/shared"

import { useSelectedVenue } from "@/components/venue-admin/shell/use-selected-venue"
import { ChangeRoleDialog } from "@/components/venue-admin/team/change-role-dialog"
import { MembersCard } from "@/components/venue-admin/team/members-card"
import { PendingInvitesCard } from "@/components/venue-admin/team/pending-invites-card"
import { RemoveMemberDialog } from "@/components/venue-admin/team/remove-member-dialog"
import { RoleGuide } from "@/components/venue-admin/team/role-guide"
import { TeamInviteForm } from "@/components/venue-admin/team/team-invite-form"
import { PageHeader } from "@/components/venue-admin/ui"
import { useVenueTeam } from "@/hooks/venue-admin/use-venue-team"
import { getApiErrorMessage } from "@/lib/api/api-error"

/** Keyed by venue, so an open dialog never carries over to another one. */
function TeamPage(): React.JSX.Element {
  const { venue } = useSelectedVenue()
  return <TeamContent key={venue?.id ?? ""} />
}

function TeamContent(): React.JSX.Element {
  const { venue, isPending } = useSelectedVenue()
  const venueId = venue?.id
  const team = useVenueTeam(venueId)
  const [removing, setRemoving] = useState<VenueTeamMember | null>(null)
  const [changing, setChanging] = useState<VenueTeamMember | null>(null)
  const data = team.data

  const errorMessage =
    !isPending && !team.isPending && (team.isError || !data)
      ? getApiErrorMessage(team.error, "Couldn’t load your team.")
      : null

  return (
    <>
      <PageHeader
        description="Who can run this business, and which venues they can see."
        eyebrow="Manage"
        title="Team"
      />
      {venueId && data?.canManage ? (
        <div className="flex flex-col gap-5">
          <TeamInviteForm venueId={venueId} />
          <PendingInvitesCard venueId={venueId} />
        </div>
      ) : null}
      <div className="grid grid-cols-1 items-start gap-5 min-[901px]:grid-cols-[minmax(0,1fr)_minmax(0,320px)]">
        <MembersCard
          canManage={data?.canManage ?? false}
          errorMessage={errorMessage}
          isPending={isPending || team.isPending}
          members={data?.members}
          onChangeRole={setChanging}
          onRemove={setRemoving}
          onRetry={() => void team.refetch()}
        />
        <RoleGuide />
      </div>
      {venueId ? (
        <>
          <RemoveMemberDialog
            member={removing}
            onClose={() => setRemoving(null)}
            venueId={venueId}
          />
          <ChangeRoleDialog
            member={changing}
            onClose={() => setChanging(null)}
            venueId={venueId}
            venueName={venue?.name ?? "this venue"}
          />
        </>
      ) : null}
    </>
  )
}

export { TeamPage }
