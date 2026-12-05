import { CalendarIcon, ChevronLeftIcon, ChevronRightIcon } from "lucide-react"

import { Button } from "@workspace/ui/components/button"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@workspace/ui/components/select"
import { Switch } from "@workspace/ui/components/switch"

import {
  SegmentedControl,
  type SegmentedOption,
} from "@/components/venue-admin/ui"

import type { CalendarView } from "./calendar-model"

type CourtOption = { courtId: string; name: string }

type CalendarToolbarProps = {
  view: CalendarView
  onViewChange: (view: CalendarView) => void
  rangeLabel: string
  onPrevious: () => void
  onNext: () => void
  onToday: () => void
  /** Week view shows one court at a time. */
  courts: readonly CourtOption[]
  courtId: string | undefined
  onCourtChange: (courtId: string) => void
  showCancelled: boolean
  onShowCancelledChange: (show: boolean) => void
}

const NAV_BUTTON = "size-9 rounded-lg"

/** Month is designed but not backed; it is listed so it shows, and cannot be chosen. */
type ViewOption = CalendarView | "month"

const VIEW_OPTIONS: readonly SegmentedOption<ViewOption>[] = [
  { value: "day", label: "Day" },
  { value: "week", label: "Week" },
  { value: "month", label: "Month", disabled: true },
]

function CalendarToolbar({
  view,
  onViewChange,
  rangeLabel,
  onPrevious,
  onNext,
  onToday,
  courts,
  courtId,
  onCourtChange,
  showCancelled,
  onShowCancelledChange,
}: CalendarToolbarProps): React.JSX.Element {
  const unit = view === "day" ? "day" : "week"
  return (
    <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border px-5 py-4">
      <div className="flex flex-wrap items-center gap-3.5">
        <SegmentedControl
          label="View"
          onChange={(next) => {
            if (next !== "month") onViewChange(next)
          }}
          options={VIEW_OPTIONS}
          value={view}
        />
        <label className="flex items-center gap-2.5 text-[12.5px] font-medium">
          <Switch
            aria-label="Show cancelled bookings"
            checked={showCancelled}
            onCheckedChange={onShowCancelledChange}
          />
          Show cancelled
        </label>
        {view === "week" && courts.length > 0 ? (
          <Select onValueChange={onCourtChange} value={courtId}>
            <SelectTrigger aria-label="Court" className="h-9 w-40 rounded-lg">
              <SelectValue placeholder="Court" />
            </SelectTrigger>
            <SelectContent className="site-theme font-workspace">
              {courts.map((c) => (
                <SelectItem key={c.courtId} value={c.courtId}>
                  {c.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        ) : null}
      </div>
      <nav aria-label={`Change ${unit}`} className="flex items-center gap-2">
        <Button
          aria-label={`Previous ${unit}`}
          className={NAV_BUTTON}
          onClick={onPrevious}
          size="icon"
          type="button"
          variant="outline"
        >
          <ChevronLeftIcon className="size-[18px]" />
        </Button>
        <div className="inline-flex h-9 min-w-[218px] items-center justify-center gap-2 rounded-lg border border-border bg-card px-3.5 text-[13px] font-medium">
          <CalendarIcon aria-hidden="true" className="size-4" />
          {rangeLabel}
        </div>
        <Button
          aria-label={`Next ${unit}`}
          className={NAV_BUTTON}
          onClick={onNext}
          size="icon"
          type="button"
          variant="outline"
        >
          <ChevronRightIcon className="size-[18px]" />
        </Button>
        <Button
          className="h-9 rounded-lg px-3.5 text-[13px] font-medium"
          onClick={onToday}
          type="button"
          variant="outline"
        >
          Today
        </Button>
      </nav>
    </div>
  )
}

export { CalendarToolbar }
export type { CourtOption }
