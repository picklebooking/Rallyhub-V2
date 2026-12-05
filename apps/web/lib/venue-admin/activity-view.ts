import type { ActivityLogEntry } from "@workspace/shared"

import { formatPrice } from "../booking/money.ts"

/** Internal ids that mean nothing to a manager. */
const HIDDEN_KEYS = new Set(["resolvedById", "venueId", "tenantId", "userId"])
/** Venue snapshots and flags used by the table, not worth repeating as details. */
const HIDDEN_META = new Set(["venueName", "venueTimezone", "seed", "reference"])

const LABELS: Record<string, string> = {
  start: "Starts",
  end: "Ends",
  hasQr: "Has payment QR",
  qrChanged: "Payment QR changed",
  hasSearch: "Used a search",
}

const ROLE_LABEL: Record<string, string> = {
  OWNER: "Owner",
  STAFF: "Staff",
  PLATFORM_ADMIN: "Platform admin",
  SYSTEM: "System",
}

function humanizeKey(key: string): string {
  if (LABELS[key]) return LABELS[key]
  const words = key
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replace(/_/g, " ")
    .toLowerCase()
  return words.charAt(0).toUpperCase() + words.slice(1)
}

const ISO = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/
const MONEY_KEY = /(rate|total|amount|price|fee)/i

function formatDate(
  iso: string,
  timeZone: string | null,
  seconds = false
): string {
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    ...(seconds ? { second: "2-digit" } : {}),
    ...(timeZone ? { timeZone } : {}),
  }).format(new Date(iso))
}

function formatValue(
  key: string,
  value: unknown,
  timeZone: string | null
): string {
  if (value === null || value === undefined || value === "") return "Not set"
  if (typeof value === "boolean") return value ? "Yes" : "No"
  if (Array.isArray(value))
    return value.length === 0
      ? "None"
      : value.map((item) => formatValue(key, item, timeZone)).join(", ")
  if (typeof value === "number") return String(value)
  if (typeof value === "string") {
    if (ISO.test(value)) return formatDate(value, timeZone)
    if (/^[A-Z][A-Z0-9_]+$/.test(value)) return humanizeKey(value.toLowerCase())
    if (MONEY_KEY.test(key) && /^\d+(\.\d+)?$/.test(value))
      return formatPrice(value)
    return value
  }
  if (typeof value === "object")
    return Object.entries(value as Record<string, unknown>)
      .filter(([, v]) => v !== undefined && v !== null)
      .map(([k, v]) => `${humanizeKey(k)}: ${formatValue(k, v, timeZone)}`)
      .join(", ")
  return String(value)
}

type ChangeRow = { label: string; before: string; after: string }
type RecordedRow = { label: string; value: string }
type Fact = { label: string; value: string }

type EntryDetails = {
  title: string
  who: string
  whoDetail: string
  when: string
  /** `changed` = before and after; `recorded` = only values (created); `removed`. */
  kind: "changed" | "recorded" | "removed" | "none"
  rows: (ChangeRow | RecordedRow)[]
  extras: Fact[]
}

const visible = (record: Record<string, unknown> | null): [string, unknown][] =>
  Object.entries(record ?? {}).filter(([key]) => !HIDDEN_KEYS.has(key))

function describeEntry(
  entry: ActivityLogEntry,
  timeZone: string | null
): EntryDetails {
  const before = entry.before
  const after = entry.after
  let kind: EntryDetails["kind"] = "none"
  let rows: EntryDetails["rows"] = []

  if (before && after) {
    kind = "changed"
    const keys = [
      ...new Set([...visible(before), ...visible(after)].map(([k]) => k)),
    ]
    rows = keys
      .filter(
        (key) => JSON.stringify(before[key]) !== JSON.stringify(after[key])
      )
      .map((key) => ({
        label: humanizeKey(key),
        before: formatValue(key, before[key], timeZone),
        after: formatValue(key, after[key], timeZone),
      }))
  } else if (after || before) {
    kind = after ? "recorded" : "removed"
    rows = visible(after ?? before).map(([key, value]) => ({
      label: humanizeKey(key),
      value: formatValue(key, value, timeZone),
    }))
  }

  const extras = Object.entries(entry.metadata ?? {})
    .filter(([key, value]) => !HIDDEN_META.has(key) && value !== undefined)
    .map(([key, value]) => ({
      label: humanizeKey(key),
      value: formatValue(key, value, timeZone),
    }))

  return {
    title: entry.actionLabel,
    who: entry.actorName,
    whoDetail: [ROLE_LABEL[entry.actorRole], entry.actorEmail]
      .filter(Boolean)
      .join(" · "),
    when: formatDate(entry.createdAt, timeZone, true),
    kind,
    rows,
    extras,
  }
}

export { describeEntry, formatValue, humanizeKey }
export type { ChangeRow, EntryDetails, Fact, RecordedRow }
