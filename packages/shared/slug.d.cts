export type SlugIssue =
  | "too_short"
  | "too_long"
  | "invalid_characters"
  | "consecutive_hyphens"
  | "reserved"
export function slugIssue(slug: string): SlugIssue | null
export const MAX_SLUG_LENGTH: number
