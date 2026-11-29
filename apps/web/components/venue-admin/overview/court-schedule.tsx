import type { VenueDashboardResponse } from "@workspace/shared"

import { cn } from "@workspace/ui/lib/utils"

import {
  blockPlacement,
  blockStyleKey,
  formatClock,
  formatRange,
  nowFraction,
  timelineColumns,
  type BlockStyleKey,
} from "@/lib/venue-admin/dashboard-view"

const BLOCK_CLASS: Record<BlockStyleKey, string> = {
  confirmed: "bg-primary text-primary-foreground",
  submitted:
    "border border-dashed border-primary bg-blue-soft text-blue-soft-foreground",
  unpaid: "bg-ball text-ball-foreground",
}
const STATUS_TEXT: Record<BlockStyleKey, string> = {
  confirmed: "Confirmed",
  submitted: "To verify",
  unpaid: "Unpaid",
}
const HATCH =
  "bg-[repeating-linear-gradient(135deg,var(--border)_0_4px,var(--surface-soft)_4px_8px)] text-muted-foreground"
const LABEL_WIDTH = "w-28"

const LEGEND: { key: BlockStyleKey | "maintenance"; label: string; swatch: string }[] = [
  { key: "confirmed", label: "Confirmed", swatch: "bg-primary" },
  {
    key: "submitted",
    label: "Payment submitted",
    swatch: "border border-dashed border-primary bg-blue-soft",
  },
  { key: "unpaid", label: "Awaiting payment", swatch: "bg-ball" },
  { key: "maintenance", label: "Unavailable", swatch: HATCH },
]

function CourtSchedule({
  data,
  now,
}: {
  data: VenueDashboardResponse
  now: Date | null
}) {
  const timeline = timelineColumns(data.openWindow)
  const tz = data.timezone
  const nowAt =
    timeline && now ? nowFraction(now, tz, timeline) : null
  const showNow = nowAt !== null && now !== null && isSameLocalDay(now, tz, data.date)
  const hasBlocks = data.courts.some((court) => court.blocks.length > 0)

  return (
    <section
      aria-labelledby="schedule-heading"
      className="rounded-3xl border border-border bg-card p-5 md:p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2
          className="font-heading text-xl font-semibold tracking-[-0.02em]"
          id="schedule-heading"
        >
          Court schedule
        </h2>
        <ul className="flex flex-wrap gap-x-4 gap-y-1.5 text-xs font-medium text-muted-foreground">
          {LEGEND.map((item) => (
            <li className="flex items-center gap-1.5" key={item.key}>
              <span
                aria-hidden="true"
                className={cn("size-3 rounded-[4px]", item.swatch)}
              />
              {item.label}
            </li>
          ))}
        </ul>
      </div>

      {data.courts.length === 0 ? (
        <p className="mt-4 text-sm text-muted-foreground">
          This venue has no courts yet, so there is no schedule to show.
        </p>
      ) : !timeline ? (
        <p className="mt-4 text-sm text-muted-foreground">
          Closed this day. No opening hours are set for it.
        </p>
      ) : (
        <>
          <div className="mt-4 overflow-x-auto pb-1">
            <div className="relative min-w-[880px]">
              <div className="flex pb-2 text-xs font-medium text-faint-foreground">
                <span className={cn("shrink-0", LABEL_WIDTH)} />
                <div
                  className="grid flex-1"
                  style={{
                    gridTemplateColumns: `repeat(${timeline.labels.length}, minmax(0, 1fr))`,
                  }}
                >
                  {timeline.labels.map((label, i) => (
                    <span key={`${label}-${i}`}>{label}</span>
                  ))}
                </div>
              </div>

              <ul>
                {data.courts.map((court) => {
                  const unavailable = court.status !== "ACTIVE"
                  return (
                    <li
                      className="flex h-[60px] border-t border-line-soft"
                      key={court.courtId}
                    >
                      <div
                        className={cn(
                          "flex shrink-0 flex-col justify-center",
                          LABEL_WIDTH
                        )}
                      >
                        <span className="text-sm font-semibold">
                          {court.name}
                        </span>
                        {unavailable ? (
                          <span className="text-xs text-muted-foreground">
                            {court.status === "MAINTENANCE"
                              ? "Maintenance"
                              : "Inactive"}
                          </span>
                        ) : null}
                      </div>
                      <div
                        className="relative flex-1"
                        style={{
                          backgroundImage:
                            "linear-gradient(to right, var(--line-soft) 1px, transparent 1px)",
                          backgroundSize: `calc(100% / ${timeline.labels.length}) 100%`,
                        }}
                      >
                        {unavailable ? (
                          <div
                            className={cn(
                              "absolute inset-x-0.5 inset-y-1.5 flex items-center rounded-[10px] px-3 text-xs font-medium",
                              HATCH
                            )}
                          >
                            {court.status === "MAINTENANCE"
                              ? "Under maintenance"
                              : "Not in use"}
                          </div>
                        ) : (
                          court.blocks.map((block) => {
                            const key = blockStyleKey(block.status)
                            const place = blockPlacement(block, tz, timeline)
                            if (!key || !place) return null
                            const who = block.playerName ?? "Player"
                            return (
                              <div
                                aria-label={`${who}, ${formatRange(block.start, block.end, tz)}, ${STATUS_TEXT[key]}`}
                                className="absolute inset-y-0"
                                key={`${block.reference}-${block.start}`}
                                role="img"
                                style={{
                                  left: `${place.left * 100}%`,
                                  width: `${place.width * 100}%`,
                                }}
                                title={`${who} · ${formatRange(block.start, block.end, tz)} · ${STATUS_TEXT[key]}`}
                              >
                                <div
                                  className={cn(
                                    "absolute inset-x-0.5 inset-y-1.5 overflow-hidden rounded-[10px] px-2 py-1.5 text-xs font-medium leading-tight",
                                    BLOCK_CLASS[key]
                                  )}
                                >
                                  <span className="block truncate">{who}</span>
                                  {key !== "confirmed" ? (
                                    <span className="block truncate opacity-80">
                                      {STATUS_TEXT[key]}
                                    </span>
                                  ) : null}
                                </div>
                              </div>
                            )
                          })
                        )}
                      </div>
                    </li>
                  )
                })}
              </ul>

              {showNow && now ? (
                <div
                  aria-hidden="true"
                  className={cn(
                    "pointer-events-none absolute inset-y-0 right-0",
                    "left-28"
                  )}
                >
                  <div
                    className="absolute inset-y-0 w-0.5 bg-closed"
                    style={{ left: `${(nowAt ?? 0) * 100}%` }}
                  >
                    <span className="absolute -top-0.5 left-1/2 -translate-x-1/2 -translate-y-full whitespace-nowrap rounded-md bg-closed px-1.5 py-0.5 text-[10px] font-semibold text-primary-foreground">
                      {formatClock(now, tz)}
                    </span>
                  </div>
                </div>
              ) : null}
            </div>
          </div>
          {!hasBlocks ? (
            <p className="mt-3 text-sm text-muted-foreground">
              No bookings yet on this day.
            </p>
          ) : null}
        </>
      )}
    </section>
  )
}

function isSameLocalDay(now: Date, timezone: string, date: string): boolean {
  const today = new Intl.DateTimeFormat("en-CA", {
    timeZone: timezone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now)
  return today === date
}

export { CourtSchedule }
