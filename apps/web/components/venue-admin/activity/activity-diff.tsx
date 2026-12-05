import type { ActivityLogEntry } from "@workspace/shared"

import { diffRows } from "@/lib/validations/activity-log"

/** Before and after values for the fields this entry changed. */
function ActivityDiff({
  entry,
}: {
  entry: ActivityLogEntry
}): React.JSX.Element {
  const rows = diffRows(entry.before, entry.after)
  return (
    <div className="flex flex-col gap-3 text-[13px]">
      <p className="text-muted-foreground">
        {entry.actorName}
        {entry.actorEmail ? ` (${entry.actorEmail})` : ""} · {entry.summary}
      </p>
      {rows.length === 0 ? (
        <p className="text-muted-foreground">No field changes were recorded.</p>
      ) : (
        <dl className="grid grid-cols-[minmax(0,10rem)_minmax(0,1fr)_minmax(0,1fr)] gap-x-4 gap-y-1.5">
          <dt className="text-[11.5px] font-semibold tracking-[0.05em] text-muted-foreground uppercase">
            Field
          </dt>
          <dd className="text-[11.5px] font-semibold tracking-[0.05em] text-muted-foreground uppercase">
            Before
          </dd>
          <dd className="text-[11.5px] font-semibold tracking-[0.05em] text-muted-foreground uppercase">
            After
          </dd>
          {rows.map((row) => (
            <div className="contents" key={row.field}>
              <dt className="font-medium break-words">{row.field}</dt>
              <dd className="break-words text-muted-foreground">
                {row.before}
              </dd>
              <dd className="font-medium break-words">{row.after}</dd>
            </div>
          ))}
        </dl>
      )}
    </div>
  )
}

export { ActivityDiff }
