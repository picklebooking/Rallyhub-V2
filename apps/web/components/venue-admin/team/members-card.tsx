"use client"

import { useState } from "react"
import { Search, Shield } from "lucide-react"
import type { VenueTeamMember } from "@workspace/shared"

import { Button } from "@workspace/ui/components/button"
import { Skeleton } from "@workspace/ui/components/skeleton"

import {
  AvatarInitials,
  PaginationBar,
  SectionHeader,
  StatusChip,
  TableCard,
  TD_CLASS,
  TH_CLASS,
  TR_CLASS,
  ComingSoon,
} from "@/components/venue-admin/ui"

type MembersCardProps = {
  members: VenueTeamMember[] | undefined
  isPending: boolean
  errorMessage: string | null
  canManage: boolean
  onRetry: () => void
  onRemove: (member: VenueTeamMember) => void
  onChangeRole: (member: VenueTeamMember) => void
}

function summaryOf(count: number): string {
  return count === 1 ? "1 member" : `${count} members`
}

function matches(member: VenueTeamMember, query: string): boolean {
  const needle = query.trim().toLowerCase()
  if (!needle) return true
  return (
    member.email.toLowerCase().includes(needle) ||
    (member.name ?? "").toLowerCase().includes(needle)
  )
}

function MembersCard({
  members,
  isPending,
  errorMessage,
  canManage,
  onRetry,
  onRemove,
  onChangeRole,
}: MembersCardProps): React.JSX.Element {
  const [query, setQuery] = useState("")
  const visible = (members ?? []).filter((member) => matches(member, query))

  const search = (
    <label className="flex h-[38px] w-60 items-center gap-2 rounded-lg border border-border bg-card px-3 text-subtle focus-within:border-primary focus-within:ring-3 focus-within:ring-ring/50">
      <Search aria-hidden="true" className="size-[15px] shrink-0" />
      <input
        aria-label="Search members"
        className="min-w-0 flex-1 bg-transparent text-foreground outline-none placeholder:text-subtle"
        onChange={(event) => setQuery(event.target.value)}
        placeholder="Search members"
        type="search"
        value={query}
      />
    </label>
  )

  let body: React.JSX.Element
  if (isPending) {
    body = (
      <div className="flex flex-col gap-3 p-5">
        <Skeleton className="h-12 w-full rounded-lg" />
        <Skeleton className="h-12 w-full rounded-lg" />
      </div>
    )
  } else if (errorMessage !== null) {
    body = (
      <div className="flex flex-wrap items-center gap-3 p-5" role="alert">
        <p className="text-muted-foreground">{errorMessage}</p>
        <Button
          className="h-9 rounded-lg"
          onClick={onRetry}
          type="button"
          variant="outline"
        >
          Try again
        </Button>
      </div>
    )
  } else if (visible.length === 0) {
    body = (
      <p className="p-5 text-muted-foreground">
        {members?.length
          ? "No members match your search."
          : "No one has access yet."}
      </p>
    )
  } else {
    body = (
      <table className="w-full min-w-[680px] border-collapse">
        <thead>
          <tr>
            <th className={TH_CLASS} scope="col">
              Member
            </th>
            <th className={TH_CLASS} scope="col">
              Role
            </th>
            <th className={TH_CLASS} scope="col">
              Access
            </th>
            <th className={TH_CLASS} scope="col">
              <ComingSoon>Status</ComingSoon>
            </th>
            <th className={TH_CLASS} scope="col">
              <ComingSoon>Last active</ComingSoon>
            </th>
            <th className={`${TH_CLASS} w-52`} scope="col">
              <span className="sr-only">Actions</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {visible.map((member) => (
            <MemberRow
              key={member.id}
              member={member}
              onChangeRole={onChangeRole}
              onRemove={onRemove}
            />
          ))}
        </tbody>
      </table>
    )
  }

  return (
    <TableCard
      footer={
        <PaginationBar
          summary={
            canManage
              ? "Every business keeps at least one active owner."
              : "Only business owners can invite or remove people."
          }
        />
      }
      header={
        <SectionHeader
          actions={search}
          description={members ? summaryOf(members.length) : undefined}
          id="mem-h"
          title="Members"
        />
      }
      label="Members"
    >
      {body}
    </TableCard>
  )
}

function MemberRow({
  member,
  onRemove,
  onChangeRole,
}: {
  member: VenueTeamMember
  onRemove: (member: VenueTeamMember) => void
  onChangeRole: (member: VenueTeamMember) => void
}): React.JSX.Element {
  const display = member.name ?? member.email
  const isOwner = member.role === "OWNER"
  return (
    <tr className={TR_CLASS}>
      <td className={TD_CLASS}>
        <div className="flex min-w-0 items-center gap-2.5">
          <AvatarInitials imageUrl={member.imageUrl} name={display} size="lg" />
          <div className="min-w-0">
            <b className="block leading-[1.25] font-semibold">
              {display}
              {member.isYou ? (
                <span className="ml-2 font-normal text-muted-foreground">
                  (you)
                </span>
              ) : null}
            </b>
            {member.name ? (
              <span className="text-[12.5px] text-muted-foreground">
                {member.email}
              </span>
            ) : null}
          </div>
        </div>
      </td>
      <td className={TD_CLASS}>
        <StatusChip noDot tone={isOwner ? "primary" : "neutral"}>
          {isOwner ? (
            <Shield aria-hidden="true" className="size-[15px]" />
          ) : null}
          {isOwner ? "Owner" : "Staff"}
        </StatusChip>
      </td>
      <td className={TD_CLASS}>
        {member.scope === "TENANT" ? "All venues" : "This venue only"}
      </td>
      <td className={`${TD_CLASS} text-muted-foreground`}>—</td>
      <td className={`${TD_CLASS} text-muted-foreground`}>—</td>
      <td className={TD_CLASS}>
        <div className="flex justify-end gap-2">
          {member.canChangeRole ? (
            <Button
              aria-label={`Make ${display} ${isOwner ? "staff" : "an owner"}`}
              className="h-[30px] rounded-lg"
              onClick={() => onChangeRole(member)}
              size="sm"
              type="button"
              variant="outline"
            >
              {isOwner ? "Make staff" : "Make owner"}
            </Button>
          ) : null}
          {member.canRemove ? (
            <Button
              aria-label={`Remove ${display}`}
              className="h-[30px] rounded-lg"
              onClick={() => onRemove(member)}
              size="sm"
              type="button"
              variant="outline"
            >
              Remove
            </Button>
          ) : null}
        </div>
      </td>
    </tr>
  )
}

export { MembersCard }
