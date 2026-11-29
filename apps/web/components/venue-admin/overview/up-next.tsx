import type { VenueDashboardResponse } from "@workspace/shared"

import { cn } from "@workspace/ui/lib/utils"

import {
  blockStyleKey,
  formatClock,
  upNext,
  type BlockStyleKey,
} from "@/lib/venue-admin/dashboard-view"

const PILL: Record<BlockStyleKey, { text: string; className: string }> = {
  confirmed: { text: "Confirmed", className: "bg-primary text-primary-foreground" },
  submitted: {
    text: "To verify",
    className: "border border-dashed border-primary bg-blue-soft text-blue-soft-foreground",
  },
  unpaid: { text: "Unpaid", className: "bg-ball text-ball-foreground" },
}

function UpNext({
  courts,
  now,
  timezone,
}: {
  courts: VenueDashboardResponse["courts"]
  now: Date | null
  timezone: string
}) {
  const items = now ? upNext(courts, now) : []

  return (
    <section
      aria-labelledby="next-heading"
      className="rounded-3xl border border-border bg-card p-5 md:p-6"
    >
      <h2
        className="font-heading text-xl font-semibold tracking-[-0.02em]"
        id="next-heading"
      >
        Up next
      </h2>
      {items.length === 0 ? (
        <p className="mt-3 text-sm text-muted-foreground">
          Nothing else booked for the rest of this day.
        </p>
      ) : (
        <ul className="mt-2 divide-y divide-line-soft">
          {items.map((item) => {
            const key = blockStyleKey(item.status)
            if (!key) return null
            return (
              <li
                className="flex items-center gap-3 py-3"
                key={`${item.reference}-${item.courtId}-${item.start}`}
              >
                <span className="w-[72px] shrink-0 text-sm font-semibold tabular-nums">
                  {formatClock(item.start, timezone)}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium">
                    {item.playerName ?? "Player"}
                  </span>
                  <span className="block truncate text-xs text-muted-foreground">
                    {item.courtName}
                  </span>
                </span>
                <span
                  className={cn(
                    "shrink-0 rounded-full px-2.5 py-1 text-xs font-medium",
                    PILL[key].className
                  )}
                >
                  {PILL[key].text}
                </span>
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}

export { UpNext }
