import type { PreviewTeamInviteResponse } from "@workspace/shared"

type InviteView =
  | "sign-in"
  | "wrong-account"
  | "ready"
  | "expired"
  | "revoked"
  | "accepted"
  | "invalid"

/** What an invite link should show; the API still enforces every rule. */
function inviteView(
  preview: PreviewTeamInviteResponse,
  sessionEmail: string | null
): InviteView {
  if (preview.status === "INVALID") return "invalid"
  if (preview.status === "EXPIRED") return "expired"
  if (preview.status === "REVOKED") return "revoked"
  if (preview.status === "ACCEPTED") return "accepted"
  if (sessionEmail === null) return "sign-in"
  return sessionEmail.trim().toLowerCase() ===
    preview.email.trim().toLowerCase()
    ? "ready"
    : "wrong-account"
}

export { inviteView }
export type { InviteView }
