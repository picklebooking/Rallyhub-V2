"use client"

import { Search } from "lucide-react"

import { ComingSoonBadge, SegmentedControl } from "@/components/venue-admin/ui"
import { DateRangePopover } from "@/components/venue-admin/bookings/date-range-popover"

type BookingsToolbarProps = {
  search: string
  onSearchChange: (value: string) => void
  from: string
  to: string
  rangeError: string | null
  onRangeChange: (range: { from: string; to: string }) => void
}

const VIEW_OPTIONS = [
  { value: "list", label: "List" },
  { value: "cards", label: "Cards" },
  { value: "calendar", label: "Calendar" },
] as const

function BookingsToolbar({
  search,
  onSearchChange,
  from,
  to,
  rangeError,
  onRangeChange,
}: BookingsToolbarProps): React.JSX.Element {
  return (
    <div className="flex flex-wrap items-center gap-3 px-5 py-4">
      <label className="flex h-[38px] min-w-60 flex-1 items-center gap-2 rounded-lg border border-border bg-card px-3 text-subtle focus-within:border-primary focus-within:ring-3 focus-within:ring-ring/40">
        <Search aria-hidden="true" className="size-[15px]" />
        <input
          aria-label="Search bookings"
          className="min-w-0 flex-1 bg-transparent text-foreground outline-none placeholder:text-subtle"
          onChange={(event) => onSearchChange(event.target.value)}
          placeholder="Search reference, player name or email"
          type="search"
          value={search}
        />
      </label>
      <DateRangePopover
        error={rangeError}
        from={from}
        onChange={onRangeChange}
        to={to}
      />
      <div className="flex items-center gap-2">
        <select
          aria-disabled="true"
          aria-label="Court"
          className="h-[38px] w-[150px] rounded-lg border border-border bg-card px-3 text-sm opacity-60"
          disabled
        >
          <option>All courts</option>
        </select>
        <ComingSoonBadge />
      </div>
      <div className="flex items-center gap-2">
        <SegmentedControl
          disabled
          label="View"
          onChange={() => undefined}
          options={VIEW_OPTIONS}
          value="list"
        />
        <ComingSoonBadge />
      </div>
    </div>
  )
}

export { BookingsToolbar }
