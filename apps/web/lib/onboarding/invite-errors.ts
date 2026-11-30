import type { OwnerInviteErrorCode } from "@workspace/shared"

type InviteProblem = {
  title: string
  description: string
  /** True when the visitor can fix it themselves and try again on this page. */
  recoverable: boolean
}

const PROBLEMS: Record<string, InviteProblem> = {
  INVITE_INVALID: {
    title: "This invite link isn't valid",
    description:
      "Check that you opened the whole link you were sent. If it still doesn't work, ask us for a new one.",
    recoverable: false,
  },
  INVITE_EXPIRED: {
    title: "This invite has expired",
    description: "Ask us for a fresh invite and we'll send you a new link.",
    recoverable: false,
  },
  INVITE_REVOKED: {
    title: "This invite was cancelled",
    description:
      "It's no longer active. Contact us if you think that's a mistake.",
    recoverable: false,
  },
  INVITE_USED: {
    title: "This invite has already been used",
    description:
      "Each invite works once. If you already set up your venue, sign in to manage it.",
    recoverable: false,
  },
  INVITE_EMAIL_MISMATCH: {
    title: "This invite is for a different email",
    description:
      "It was issued to a specific email address. Sign in with that address to continue.",
    recoverable: true,
  },
}

const GENERIC: InviteProblem = {
  title: "We couldn't check this invite",
  description: "Something went wrong on our side. Try again in a moment.",
  recoverable: true,
}

/** Copy for a preview or redeem failure; unknown codes get the generic message. */
function inviteProblem(code: string | null | undefined): InviteProblem {
  return typeof code === "string" && Object.hasOwn(PROBLEMS, code)
    ? PROBLEMS[code]!
    : GENERIC
}

/** Field-level problem for a failed redeem, when the API says which field is wrong. */
function redeemFieldError(
  code: OwnerInviteErrorCode | string | null | undefined
): { field: "slug"; message: string } | null {
  return code === "SLUG_TAKEN"
    ? { field: "slug", message: "That booking URL is taken. Try another." }
    : null
}

export { inviteProblem, redeemFieldError }
export type { InviteProblem }
