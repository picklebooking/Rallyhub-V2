/** Shown on the Privacy and Terms pages. Bump when the copy materially changes. */
const LEGAL_LAST_UPDATED = "December 6, 2026"

/** Public contact for legal and privacy requests. */
const LEGAL_CONTACT_EMAIL =
  process.env.NEXT_PUBLIC_LEGAL_EMAIL?.trim() || "rallyhub.prod@gmail.com"

export { LEGAL_CONTACT_EMAIL, LEGAL_LAST_UPDATED }
