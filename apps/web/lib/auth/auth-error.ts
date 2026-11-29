type AuthErrorCopy = {
  code: string
  title: string
  description: string
  /** Where the primary action leads. */
  action: { label: string; href: string }
}

const SIGN_IN_ACTION = { label: "Back to sign in", href: "/sign-in" }

const KNOWN_ERRORS: Record<string, Omit<AuthErrorCopy, "code">> = {
  account_not_linked: {
    title: "This email already has an account",
    description:
      "Sign in with your email and password first, and verify your email from the message we sent. Once it is verified you can use Google with this address.",
    action: SIGN_IN_ACTION,
  },
  access_denied: {
    title: "Google sign-in was cancelled",
    description:
      "You did not allow access, so nothing changed. You can try again or sign in with your email and password.",
    action: SIGN_IN_ACTION,
  },
}

const FALLBACK: Omit<AuthErrorCopy, "code"> = {
  title: "We couldn't sign you in",
  description:
    "Something went wrong while signing in. Try again, or use your email and password.",
  action: SIGN_IN_ACTION,
}

/**
 * Maps the `?error=` code Better Auth appends to the error URL to page copy.
 * Only known codes are echoed back; anything else gets the generic message so
 * query-string text never reaches the page.
 */
function describeAuthError(code: string | null | undefined): AuthErrorCopy {
  const key = typeof code === "string" ? code.trim().toLowerCase() : ""
  const known = Object.hasOwn(KNOWN_ERRORS, key) ? KNOWN_ERRORS[key] : null
  return { code: known ? key : "unknown", ...(known ?? FALLBACK) }
}

/**
 * Better Auth sends users back to the verification callback with `?error=`
 * when the link is bad. Treat any such code as an unusable link.
 */
function isVerificationFailure(error: string | null | undefined): boolean {
  return typeof error === "string" && error.trim().length > 0
}

export { describeAuthError, isVerificationFailure }
export type { AuthErrorCopy }
