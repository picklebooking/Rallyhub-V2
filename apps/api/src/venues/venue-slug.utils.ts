import { slugIssue } from '@workspace/shared/slug.cjs';

export function isValidSlug(slug: string): boolean {
  return slugIssue(slug) === null;
}

export function getSlugValidationError(slug: string): string | null {
  switch (slugIssue(slug)) {
    case 'too_short':
      return 'Slug must be at least 3 characters long';
    case 'too_long':
      return 'Slug must be at most 63 characters long';
    case 'invalid_characters':
      return 'Slug must contain only lowercase letters, numbers, and hyphens, and must start and end with a letter or number';
    case 'consecutive_hyphens':
      return 'Slug must not contain consecutive hyphens';
    case 'reserved':
      return `"${slug}" is a reserved name and cannot be used as a tenant slug`;
    case null:
      return null;
  }
}
