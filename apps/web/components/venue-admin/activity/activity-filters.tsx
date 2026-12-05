import type { ActivityLogFiltersResponse } from "@workspace/shared"

import { Button } from "@workspace/ui/components/button"
import { Label } from "@workspace/ui/components/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@workspace/ui/components/select"
import { Switch } from "@workspace/ui/components/switch"

import { DateRangePopover } from "@/components/venue-admin/bookings/date-range-popover"
import {
  CATEGORIES,
  CATEGORY_LABEL,
  type ActivityFilters,
} from "@/lib/validations/activity-log"

const ALL = "all"

type ActivityFiltersBarProps = {
  filters: ActivityFilters
  options: ActivityLogFiltersResponse | undefined
  rangeError: string | null
  onChange: (patch: Partial<ActivityFilters>) => void
  onClear: () => void
  hasActive: boolean
  optionsFailed?: boolean
  onRetryOptions?: () => void
}

const TRIGGER =
  "h-[38px] w-[170px] rounded-lg border-border bg-card text-sm shadow-none"

function ActivityFiltersBar({
  filters,
  options,
  rangeError,
  onChange,
  onClear,
  hasActive,
  optionsFailed = false,
  onRetryOptions,
}: ActivityFiltersBarProps): React.JSX.Element {
  const venues = options?.venues ?? []
  const actors = options?.actors ?? []
  return (
    <div className="flex flex-wrap items-center gap-3 px-5 py-4">
      <DateRangePopover
        error={rangeError}
        from={filters.from ?? ""}
        onChange={({ from, to }) =>
          onChange({ from: from || undefined, to: to || undefined })
        }
        to={filters.to ?? ""}
      />
      <Select
        onValueChange={(value) =>
          onChange({
            category:
              value === ALL
                ? undefined
                : (value as ActivityFilters["category"]),
          })
        }
        value={filters.category ?? ALL}
      >
        <SelectTrigger aria-label="Type of activity" className={TRIGGER}>
          <SelectValue />
        </SelectTrigger>
        <SelectContent className="site-theme font-workspace">
          <SelectItem value={ALL}>All activity</SelectItem>
          {CATEGORIES.map((category) => (
            <SelectItem key={category} value={category}>
              {CATEGORY_LABEL[category]}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <Select
        onValueChange={(value) =>
          onChange({ actorId: value === ALL ? undefined : value })
        }
        value={filters.actorId ?? ALL}
      >
        <SelectTrigger aria-label="Person" className={TRIGGER}>
          <SelectValue />
        </SelectTrigger>
        <SelectContent className="site-theme font-workspace">
          <SelectItem value={ALL}>Everyone</SelectItem>
          {actors.map((actor) => (
            <SelectItem key={actor.id} value={actor.id}>
              {actor.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      {venues.length > 1 ? (
        <Select
          onValueChange={(value) =>
            onChange({ venueId: value === ALL ? undefined : value })
          }
          value={filters.venueId ?? ALL}
        >
          <SelectTrigger aria-label="Venue" className={TRIGGER}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent className="site-theme font-workspace">
            <SelectItem value={ALL}>All venues</SelectItem>
            {venues.map((venue) => (
              <SelectItem key={venue.id} value={venue.id}>
                {venue.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      ) : null}
      <div className="flex items-center gap-2">
        <Switch
          checked={filters.includeArchived === true}
          id="activity-include-archived"
          onCheckedChange={(checked) =>
            onChange({ includeArchived: checked ? true : undefined })
          }
          size="sm"
        />
        <Label
          className="text-[13px] font-normal text-muted-foreground"
          htmlFor="activity-include-archived"
        >
          Include archived
        </Label>
      </div>
      {optionsFailed ? (
        <span
          className="flex items-center gap-2 text-[13px] text-bad"
          role="alert"
        >
          Couldn’t load the people and venue lists.
          <Button
            className="h-[30px] rounded-[7px] px-2.5 text-xs font-medium"
            onClick={onRetryOptions}
            type="button"
            variant="outline"
          >
            Retry
          </Button>
        </span>
      ) : null}
      {hasActive ? (
        <Button
          className="h-9 rounded-lg px-3 text-[13px]"
          onClick={onClear}
          type="button"
          variant="ghost"
        >
          Clear filters
        </Button>
      ) : null}
    </div>
  )
}

export { ActivityFiltersBar }
