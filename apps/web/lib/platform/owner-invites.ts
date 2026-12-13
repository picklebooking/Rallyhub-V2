import type { OwnerInviteStatus, OwnerInviteSummary } from "@workspace/shared"

export function inviteLink(origin: string, path: string): string {
  return new URL(path, origin).toString()
}

export type InviteFailure =
  | "signed-out"
  | "forbidden"
  | "uncertain"
  | "rejected"

export function inviteFailure(statusCode: number | null): InviteFailure {
  if (statusCode === 401) return "signed-out"
  if (statusCode === 403) return "forbidden"
  if (statusCode === null || statusCode === 408 || statusCode >= 500)
    return "uncertain"
  return "rejected"
}

export const INVITE_STATUS: Record<
  OwnerInviteStatus,
  { label: string; tone: "info" | "ok" | "neutral" | "bad" }
> = {
  UNUSED: { label: "Waiting", tone: "info" },
  REDEEMED: { label: "Used", tone: "ok" },
  EXPIRED: { label: "Expired", tone: "neutral" },
  REVOKED: { label: "Revoked", tone: "bad" },
}

export function businessLabel(
  invite: Pick<OwnerInviteSummary, "status" | "tenant">
): string {
  if (invite.status !== "REDEEMED") return "—"
  return invite.tenant?.name ?? "Business removed"
}

export function inviteCounts(
  invites: Pick<OwnerInviteSummary, "status">[]
): Record<OwnerInviteStatus, number> {
  const counts: Record<OwnerInviteStatus, number> = {
    UNUSED: 0,
    REDEEMED: 0,
    EXPIRED: 0,
    REVOKED: 0,
  }
  for (const invite of invites) counts[invite.status] += 1
  return counts
}

/** Tells apart invites that look alike. An id, never the token. */
export function inviteRef(id: string): string {
  return `#${id.slice(-6)}`
}

export function inviteDateTime(value: string): string {
  return new Date(value).toLocaleString("en-PH", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  })
}
