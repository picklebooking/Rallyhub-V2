"use client"

import { Search } from "lucide-react"

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@workspace/ui/components/select"

import { SegmentedControl } from "@/components/venue-admin/ui"
import { DateRangePopover } from "@/components/venue-admin/bookings/date-range-popover"

type BookingsToolbarProps = {
  search: string
  onSearchChange: (value: string) => void
  from: string
  to: string
  rangeError: string | null
  onRangeChange: (range: { from: string; to: string }) => void
  courts: readonly { courtId: string; name: string }[]
  /** Empty means every court. */
  courtId: string
  onCourtChange: (courtId: string) => void
}

const ALL_COURTS = "all"

/** Only the list view is built; Card and Calendar show "Coming soon". */
const VIEW_OPTIONS = [
  { value: "list", label: "List" },
  { value: "card", label: "Card", disabled: true },
  { value: "calendar", label: "Calendar", disabled: true },
] as const

function BookingsToolbar({
  search,
  onSearchChange,
  from,
  to,
  rangeError,
  onRangeChange,
  courts,
  courtId,
  onCourtChange,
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
      <Select
        onValueChange={(value) =>
          onCourtChange(value === ALL_COURTS ? "" : value)
        }
        value={courtId || ALL_COURTS}
      >
        <SelectTrigger
          aria-label="Court"
          className="h-[38px] w-[150px] rounded-lg border-border bg-card text-sm shadow-none"
        >
          <SelectValue />
        </SelectTrigger>
        <SelectContent className="site-theme font-workspace">
          <SelectItem value={ALL_COURTS}>All courts</SelectItem>
          {courts.map((court) => (
            <SelectItem key={court.courtId} value={court.courtId}>
              {court.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <div className="ml-auto">
        <SegmentedControl
          label="View"
          onChange={() => undefined}
          options={VIEW_OPTIONS}
          value="list"
        />
      </div>
    </div>
  )
}

export { BookingsToolbar }
