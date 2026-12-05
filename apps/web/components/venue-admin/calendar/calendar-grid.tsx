import { cn } from "@workspace/ui/lib/utils"

import {
  hourText,
  type CalendarModel,
  type EventTone,
  type GridColumn,
  type GridEvent,
} from "./calendar-model"

const HOUR_PX = 64

const TONE_CLASS: Record<EventTone, string> = {
  pl: "border-ok/30 bg-ok-soft text-ok",
  op: "border-info/30 bg-info-soft text-info",
  in: "border-warn/30 bg-warn-soft text-warn",
  ca: "pointer-events-none border-dashed border-border bg-surface-2 text-muted-foreground",
  un: "border-dashed border-bad/50 bg-[repeating-linear-gradient(135deg,var(--bad-soft)_0_7px,transparent_7px_14px)] text-bad",
}

const HOUR_LINES =
  "repeating-linear-gradient(to bottom, transparent 0, transparent 63px, var(--border) 63px, var(--border) 64px)"

function EventBlock({
  event,
  height,
}: {
  event: GridEvent
  height: number
}): React.JSX.Element {
  return (
    <div
      className={cn(
        "absolute right-[5px] left-[5px] overflow-hidden rounded-lg border px-2.5 py-[7px] text-[12.5px] leading-[1.35]",
        TONE_CLASS[event.tone]
      )}
      style={{
        top: event.top * height + 2,
        height: Math.max(event.span * height - 4, 20),
      }}
      title={`${event.title} · ${event.detail}`}
    >
      <b className="block font-semibold">{event.title}</b>
      {event.detail}
    </div>
  )
}

function ColumnBody({
  column,
  height,
}: {
  column: GridColumn
  height: number
}): React.JSX.Element {
  return (
    <div className="relative" style={{ height, backgroundImage: HOUR_LINES }}>
      {column.closed ? (
        <div className="absolute inset-1 grid place-items-center rounded-lg bg-[repeating-linear-gradient(135deg,var(--border)_0_4px,var(--surface-soft)_4px_8px)] text-xs font-medium text-muted-foreground">
          Closed
        </div>
      ) : (
        column.events.map((event) => (
          <EventBlock event={event} height={height} key={event.key} />
        ))
      )}
      {column.now !== null ? (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 z-[2] h-0.5 bg-bad before:absolute before:-top-[3px] before:-left-1 before:size-2 before:rounded-full before:bg-bad before:content-['']"
          style={{ top: column.now * height }}
        />
      ) : null}
    </div>
  )
}

/** Time axis plus one column per court (day view) or day (week view). */
function CalendarGrid({
  model,
  label,
}: {
  model: CalendarModel
  label: string
}): React.JSX.Element {
  const { timeline, columns } = model
  const height = timeline.labels.length * HOUR_PX
  return (
    <div className="overflow-x-auto">
      <div
        aria-label={label}
        className="grid min-w-[780px]"
        role="group"
        style={{
          gridTemplateColumns: `72px repeat(${columns.length}, minmax(150px, 1fr))`,
        }}
      >
        <div>
          <div className="flex h-14 flex-col justify-center border-b border-border bg-surface-2 px-3.5">
            <span className="text-xs text-muted-foreground">Time</span>
          </div>
          <div aria-hidden="true" className="flex flex-col">
            {timeline.labels.map((_, i) => (
              <div
                className="h-16 px-2.5 pt-1.5 text-right text-[11.5px] text-muted-foreground tabular-nums"
                key={i}
              >
                {hourText(timeline.startHour + i)}
              </div>
            ))}
          </div>
        </div>
        {columns.map((column) => (
          <div className="border-l border-border" key={column.key}>
            <div className="flex h-14 flex-col justify-center border-b border-border bg-surface-2 px-3.5">
              <b
                className={cn(
                  "font-semibold",
                  column.isToday && "text-primary"
                )}
              >
                {column.title}
              </b>
              <span className="text-xs text-muted-foreground">
                {column.subtitle}
              </span>
            </div>
            <ColumnBody column={column} height={height} />
          </div>
        ))}
      </div>
    </div>
  )
}

export { CalendarGrid }
