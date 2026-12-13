/** An owner invite link: `/onboard` with exactly one base64url `invite` parameter. */
const INVITE_RETURN = /^\/onboard\?invite=[A-Za-z0-9_-]{16,128}$/

/** A team invite link: `/team-invite/<token>` and nothing after it. */
const TEAM_INVITE_RETURN = /^\/team-invite\/[A-Za-z0-9_-]{16,128}$/

/** Only venue paths, owner and team invite links and the exact bookings page may receive an auth return. */
export function safeReturnTo(value: string | null | undefined): string | null {
  if (typeof value !== "string" || !value) return null
  if (value === "/bookings") return value
  if (INVITE_RETURN.test(value)) return value
  if (TEAM_INVITE_RETURN.test(value)) return value
  let decoded = value
  for (let n = 0; n < 5; n++) {
    if (
      !decoded.startsWith("/venues/") ||
      decoded.includes("//") ||
      decoded.includes("\\") ||
      [...decoded].some(
        (char) => char.charCodeAt(0) <= 0x20 || char.charCodeAt(0) === 0x7f
      )
    )
      return null
    const url = new URL(decoded, "https://rallyhub.invalid")
    if (
      url.origin !== "https://rallyhub.invalid" ||
      !url.pathname.startsWith("/venues/")
    )
      return null
    try {
      const next = decodeURIComponent(decoded)
      if (next === decoded) return value
      decoded = next
    } catch {
      return null
    }
  }
  return null
}
