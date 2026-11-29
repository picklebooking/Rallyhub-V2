import type { VenueDashboardResponse } from "@workspace/shared"

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@workspace/ui/components/table"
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
      className="rounded-[24px] border border-border bg-card p-5 md:p-6"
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
        <Table className="mt-3">
          <TableHeader>
            <TableRow className="border-line-soft hover:bg-transparent">
              <TableHead className="h-10 px-3 text-xs font-medium text-muted-foreground">Time</TableHead>
              <TableHead className="h-10 px-3 text-xs font-medium text-muted-foreground">Booking</TableHead>
              <TableHead className="h-10 px-3 text-right text-xs font-medium text-muted-foreground">Status</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {items.map((item) => {
              const key = blockStyleKey(item.status)
              if (!key) return null
              return (
                <TableRow
                  className="border-line-soft hover:bg-surface-soft"
                  key={`${item.reference}-${item.courtId}-${item.start}`}
                >
                  <TableCell className="px-3 py-3 font-semibold tabular-nums">
                    {formatClock(item.start, timezone)}
                  </TableCell>
                  <TableCell className="px-3 py-3">
                    <span className="block max-w-36 truncate font-medium">
                      {item.playerName ?? "Player"}
                    </span>
                    <span className="block text-xs text-muted-foreground">
                      {item.courtName}
                    </span>
                  </TableCell>
                  <TableCell className="px-3 py-3 text-right">
                    <span
                      className={cn(
                        "inline-block rounded-full px-2.5 py-1 text-xs font-medium",
                        PILL[key].className
                      )}
                    >
                      {PILL[key].text}
                    </span>
                  </TableCell>
                </TableRow>
              )
            })}
          </TableBody>
        </Table>
      )}
    </section>
  )
}

export { UpNext }
