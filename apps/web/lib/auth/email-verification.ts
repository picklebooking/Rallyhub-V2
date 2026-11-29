import { safeReturnTo } from "./safe-return-to.ts"

const RESEND_COOLDOWN_SECONDS = 30

/** True for the 403 the API returns when a reservation needs a verified email. */
function isEmailNotVerifiedError(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    (error as { code?: unknown }).code === "EMAIL_NOT_VERIFIED"
  )
}

/**
 * Where a verification link lands. The return path rides along so the player
 * can pick their booking back up; anything unsafe is dropped.
 */
function verificationCallbackURL(returnTo?: string | null): string {
  const safe = safeReturnTo(returnTo)
  return safe
    ? `/auth/verified?returnTo=${encodeURIComponent(safe)}`
    : "/auth/verified"
}

/** The "verify your email first" page, carrying the validated return path. */
function verifyEmailHref(returnTo?: string | null): string {
  const safe = safeReturnTo(returnTo)
  return safe
    ? `/auth/verify-email?returnTo=${encodeURIComponent(safe)}`
    : "/auth/verify-email"
}

export {
  RESEND_COOLDOWN_SECONDS,
  isEmailNotVerifiedError,
  verificationCallbackURL,
  verifyEmailHref,
}
