const EMAIL = /^[^\s@<>"',;:()[\]\\]+@[^\s@<>"',;:()[\]\\]+\.[^\s@<>"',;:()[\]\\]+$/

/**
 * Venues join by invite, so the storefront offers a "Request access" email
 * instead of a sign-up path. Returns null (and the CTA is hidden) unless the
 * owner has supplied a plausible address.
 */
function requestAccessHref(email: string | null | undefined): string | null {
  const value = email?.trim()
  if (!value || !EMAIL.test(value)) return null
  return `mailto:${value}?subject=${encodeURIComponent("Request access to list a venue on RallyHub")}`
}

/** `NEXT_PUBLIC_` values are inlined at build time, so this is safe in client components. */
const REQUEST_ACCESS_HREF = requestAccessHref(
  process.env.NEXT_PUBLIC_REQUEST_ACCESS_EMAIL
)

export { REQUEST_ACCESS_HREF, requestAccessHref }
