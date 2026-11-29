/** Only forward the platform-sanitized Vercel client IP to the internal API. */
export function trustedClientIpForwardHeaders(
  incoming: Headers,
  isVercel: boolean
): Record<string, string> {
  const ip = isVercel ? incoming.get("x-vercel-forwarded-for") : null
  return ip ? { "x-forwarded-for": ip } : {}
}
