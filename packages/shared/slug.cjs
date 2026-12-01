const SLUG_PATTERN = /^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/

const RESERVED_SLUGS = new Set([
  "rallyhub-two", // Production Vercel host; never resolve it as a venue.
  "www",
  "app",
  "api",
  "admin",
  "mail",
  "smtp",
  "ftp",
  "cdn",
  "assets",
  "static",
  "docs",
  "help",
  "support",
  "billing",
  "status",
  "blog",
  "staging",
  "dev",
  "test",
  "demo",
  "sandbox",
])

const MIN_SLUG_LENGTH = 3
const MAX_SLUG_LENGTH = 63

/** Returns a contract violation code; applications own the display messages. */
function slugIssue(slug) {
  if (slug.length < MIN_SLUG_LENGTH) return "too_short"
  if (slug.length > MAX_SLUG_LENGTH) return "too_long"
  if (!SLUG_PATTERN.test(slug)) return "invalid_characters"
  if (slug.includes("--")) return "consecutive_hyphens"
  if (RESERVED_SLUGS.has(slug)) return "reserved"
  return null
}
exports.slugIssue = slugIssue
exports.MAX_SLUG_LENGTH = MAX_SLUG_LENGTH
