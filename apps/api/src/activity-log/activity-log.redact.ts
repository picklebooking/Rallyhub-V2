/** Never reveal an entire short phone number. Formatting is not retained. */
export function maskPhone(phone: string | null | undefined): string | null {
  if (!phone?.trim()) return null;
  const digits = phone.replace(/\D/g, '');
  return `••••${digits.length > 4 ? digits.slice(-4) : ''}`;
}

export function truncateText(
  value: string | null | undefined,
  max = 200,
): string | null {
  if (value === null || value === undefined) return null;
  const limit = Math.max(0, Math.floor(max));
  if (value.length <= limit) return value;
  return limit === 0 ? '' : `${value.slice(0, limit - 1)}…`;
}

/** Snapshots must be JSON-serializable; JSON normalization converts Dates to ISO. */
function normalize(value: unknown): unknown {
  return JSON.parse(JSON.stringify(value) ?? 'null') as unknown;
}

export function changedFields<T extends Record<string, unknown>>(
  before: T | null,
  after: T | null,
  allow: readonly (keyof T & string)[],
): {
  before: Record<string, unknown> | null;
  after: Record<string, unknown> | null;
} {
  const beforeDiff: Record<string, unknown> = {};
  const afterDiff: Record<string, unknown> = {};
  for (const key of allow) {
    const previous = normalize(before?.[key]);
    const next = normalize(after?.[key]);
    if (JSON.stringify(previous) === JSON.stringify(next)) continue;
    if (before !== null) beforeDiff[key] = previous;
    if (after !== null) afterDiff[key] = next;
  }
  return {
    before: Object.keys(beforeDiff).length > 0 ? beforeDiff : null,
    after: Object.keys(afterDiff).length > 0 ? afterDiff : null,
  };
}
