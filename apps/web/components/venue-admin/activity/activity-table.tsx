import { Fragment, useState } from "react"
import { ChevronRight } from "lucide-react"
import type { ActivityActorRole, ActivityLogEntry } from "@workspace/shared"

import { Button } from "@workspace/ui/components/button"
import { Skeleton } from "@workspace/ui/components/skeleton"

import { ActivityDetails } from "@/components/venue-admin/activity/activity-details"
import {
  StatusChip,
  TD_CLASS,
  TH_CLASS,
  TR_CLASS,
} from "@/components/venue-admin/ui"

const COLUMNS = ["When", "Who", "What", "Subject", "Venue", "Summary"] as const

const ROLE_LABEL: Record<ActivityActorRole, string> = {
  OWNER: "Owner",
  STAFF: "Staff",
  PLATFORM_ADMIN: "Platform admin",
  SYSTEM: "System",
}
const ROLE_TONE: Record<ActivityActorRole, "primary" | "neutral" | "info"> = {
  OWNER: "primary",
  STAFF: "neutral",
  PLATFORM_ADMIN: "info",
  SYSTEM: "neutral",
}

type ActivityTableProps = {
  entries: ActivityLogEntry[]
  venueNames: ReadonlyMap<string, string>
  timeZone: string | null
  isLoading: boolean
  /** When the list failed to load, show no empty-state text under the error. */
  hasError?: boolean
  emptyMessage: string
}

function formatWhen(iso: string, timeZone: string | null): string {
  return new Intl.DateTimeFormat("en", {
    dateStyle: "medium",
    timeStyle: "short",
    ...(timeZone ? { timeZone } : {}),
  }).format(new Date(iso))
}

/** The name recorded with the entry wins; a later rename must not rewrite history. */
function venueLabel(
  entry: ActivityLogEntry,
  venueNames: ReadonlyMap<string, string>
): string {
  if (!entry.venueId) return "Whole business"
  return typeof entry.metadata?.venueName === "string"
    ? entry.metadata.venueName
    : (venueNames.get(entry.venueId) ?? "Removed venue")
}

function ActivityRow({
  entry,
  venueNames,
  timeZone,
}: {
  entry: ActivityLogEntry
  venueNames: ReadonlyMap<string, string>
  timeZone: string | null
}): React.JSX.Element {
  const [open, setOpen] = useState(false)
  const when = formatWhen(entry.createdAt, timeZone)
  return (
    <Fragment>
      <tr className={TR_CLASS}>
        <td className={`${TD_CLASS} whitespace-nowrap`}>
          <Button
            aria-expanded={open}
            aria-label={`${open ? "Hide" : "Show"} details: ${when}, ${entry.actionLabel}`}
            className="h-auto gap-1.5 rounded-md p-0 text-left font-medium hover:bg-transparent"
            onClick={() => setOpen((value) => !value)}
            type="button"
            variant="ghost"
          >
            <ChevronRight
              aria-hidden="true"
              className={`size-[15px] text-muted-foreground transition-transform ${open ? "rotate-90" : ""}`}
            />
            {when}
          </Button>
        </td>
        <td className={TD_CLASS}>
          <div className="flex flex-wrap items-center gap-2">
            <b className="font-semibold">{entry.actorName}</b>
            <StatusChip noDot tone={ROLE_TONE[entry.actorRole]}>
              {ROLE_LABEL[entry.actorRole]}
            </StatusChip>
          </div>
        </td>
        <td className={`${TD_CLASS} font-medium`}>{entry.actionLabel}</td>
        <td className={TD_CLASS}>{entry.entityLabel ?? entry.entityType}</td>
        <td className={`${TD_CLASS} text-muted-foreground`}>
          {venueLabel(entry, venueNames)}
        </td>
        <td className={`${TD_CLASS} text-muted-foreground`}>{entry.summary}</td>
      </tr>
      {open ? (
        <tr>
          <td
            className="border-b border-border bg-surface-2 px-5 py-5"
            colSpan={COLUMNS.length}
          >
            <ActivityDetails
              entry={entry}
              timeZone={timeZone}
              venue={venueLabel(entry, venueNames)}
            />
          </td>
        </tr>
      ) : null}
    </Fragment>
  )
}

function ActivityTable({
  entries,
  venueNames,
  timeZone,
  isLoading,
  hasError = false,
  emptyMessage,
}: ActivityTableProps): React.JSX.Element {
  return (
    <table className="w-full min-w-[860px] border-collapse text-sm">
      <thead>
        <tr>
          {COLUMNS.map((column) => (
            <th className={TH_CLASS} key={column} scope="col">
              {column}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {isLoading ? (
          Array.from({ length: 6 }, (_, index) => (
            <tr className={TR_CLASS} key={index}>
              {COLUMNS.map((column) => (
                <td className={TD_CLASS} key={column}>
                  <Skeleton className="h-4 w-full max-w-40" />
                </td>
              ))}
            </tr>
          ))
        ) : entries.length === 0 && hasError ? null : entries.length === 0 ? (
          <tr>
            <td
              className="px-5 py-12 text-center text-muted-foreground"
              colSpan={COLUMNS.length}
            >
              {emptyMessage}
            </td>
          </tr>
        ) : (
          entries.map((entry) => (
            <ActivityRow
              entry={entry}
              key={entry.id}
              timeZone={timeZone}
              venueNames={venueNames}
            />
          ))
        )}
      </tbody>
    </table>
  )
}

export { ActivityTable }
