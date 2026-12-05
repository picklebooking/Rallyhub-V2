import { ArrowRight } from "lucide-react"
import type { ActivityLogEntry } from "@workspace/shared"

import {
  describeEntry,
  type ChangeRow,
  type RecordedRow,
} from "@/lib/venue-admin/activity-view"

const KIND_HEADING = {
  changed: "What changed",
  recorded: "What was recorded",
  removed: "What was removed",
  none: "Details",
} as const

function Fact({
  label,
  children,
}: {
  label: string
  children: React.ReactNode
}): React.JSX.Element {
  return (
    <div>
      <dt className="text-[11.5px] font-semibold tracking-[0.05em] text-muted-foreground uppercase">
        {label}
      </dt>
      <dd className="mt-0.5 break-words">{children}</dd>
    </div>
  )
}

function ChangeLine({ row }: { row: ChangeRow }): React.JSX.Element {
  return (
    <li className="flex flex-col gap-1.5 border-b border-border py-3 first:pt-0 last:border-b-0 last:pb-0 sm:flex-row sm:items-center sm:gap-4">
      <span className="text-[13px] font-medium sm:w-40 sm:shrink-0">
        {row.label}
      </span>
      <span className="flex flex-wrap items-center gap-2">
        <span className="rounded-md bg-bad-soft px-2 py-0.5 text-[13px] text-bad line-through decoration-1">
          {row.before}
        </span>
        <ArrowRight
          aria-label="changed to"
          className="size-3.5 text-muted-foreground"
          role="img"
        />
        <span className="rounded-md bg-ok-soft px-2 py-0.5 text-[13px] font-medium text-ok">
          {row.after}
        </span>
      </span>
    </li>
  )
}

function ValueLine({ row }: { row: RecordedRow }): React.JSX.Element {
  return (
    <li className="flex flex-col gap-0.5 border-b border-border py-2.5 first:pt-0 last:border-b-0 last:pb-0 sm:flex-row sm:gap-4">
      <span className="text-[13px] text-muted-foreground sm:w-40 sm:shrink-0">
        {row.label}
      </span>
      <span className="text-[13px] font-medium break-words">{row.value}</span>
    </li>
  )
}

/** Plain-language view of one entry: who, when, where, then what happened. */
function ActivityDetails({
  entry,
  venue,
  timeZone,
}: {
  entry: ActivityLogEntry
  venue: string
  timeZone: string | null
}): React.JSX.Element {
  const details = describeEntry(entry, timeZone)
  return (
    <div className="grid gap-5 text-sm md:grid-cols-[minmax(0,17rem)_minmax(0,1fr)]">
      <dl className="flex flex-col gap-3 rounded-lg border border-border bg-card p-4">
        <Fact label="Who">
          <b className="font-semibold">{details.who}</b>
          {details.whoDetail ? (
            <span className="block text-[13px] text-muted-foreground">
              {details.whoDetail}
            </span>
          ) : null}
        </Fact>
        <Fact label="When">{details.when}</Fact>
        <Fact label="Where">{venue}</Fact>
        <Fact label="Subject">
          {entry.entityLabel ?? entry.entityType}
          <span className="block text-[13px] text-muted-foreground">
            {entry.entityType}
          </span>
        </Fact>
      </dl>
      <div className="flex min-w-0 flex-col gap-4">
        <div>
          <h3 className="font-heading text-[15px] font-semibold">
            {details.title}
          </h3>
          <p className="mt-0.5 text-[13px] text-muted-foreground">
            {entry.summary}
          </p>
        </div>
        <section
          aria-label={KIND_HEADING[details.kind]}
          className="rounded-lg border border-border bg-card p-4"
        >
          <h4 className="mb-3 text-[11.5px] font-semibold tracking-[0.05em] text-muted-foreground uppercase">
            {KIND_HEADING[details.kind]}
          </h4>
          {details.rows.length === 0 ? (
            <p className="text-[13px] text-muted-foreground">
              {details.kind === "changed"
                ? "No values differ between before and after."
                : "No extra details were recorded for this action. The summary above is the full record."}
            </p>
          ) : (
            <ul>
              {details.rows.map((row) =>
                "before" in row ? (
                  <ChangeLine key={row.label} row={row} />
                ) : (
                  <ValueLine key={row.label} row={row} />
                )
              )}
            </ul>
          )}
        </section>
        {details.extras.length > 0 ? (
          <section
            aria-label="Also noted"
            className="rounded-lg border border-border bg-card p-4"
          >
            <h4 className="mb-3 text-[11.5px] font-semibold tracking-[0.05em] text-muted-foreground uppercase">
              Also noted
            </h4>
            <ul>
              {details.extras.map((row) => (
                <ValueLine key={row.label} row={row} />
              ))}
            </ul>
          </section>
        ) : null}
        <p className="text-xs text-muted-foreground">Entry #{entry.seq}</p>
      </div>
    </div>
  )
}

export { ActivityDetails }
