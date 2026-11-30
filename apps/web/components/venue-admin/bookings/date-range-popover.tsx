"use client"

import { Filter } from "lucide-react"

import { Button } from "@workspace/ui/components/button"
import { Input } from "@workspace/ui/components/input"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@workspace/ui/components/popover"

type DateRangePopoverProps = {
  from: string
  to: string
  error: string | null
  onChange: (range: { from: string; to: string }) => void
}

function DateRangePopover({
  from,
  to,
  error,
  onChange,
}: DateRangePopoverProps): React.JSX.Element {
  const active = from !== "" || to !== ""
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          className="h-9 gap-2 rounded-lg px-3.5 text-[13px] font-medium"
          type="button"
          variant="outline"
        >
          <Filter className="size-4" />
          {active ? `${from || "Any"} to ${to || "Any"}` : "Date range"}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="start" className="site-theme font-workspace w-72">
        <div className="flex flex-col gap-3">
          <label className="flex flex-col gap-1.5 text-[13px] font-medium">
            From
            <Input
              className="h-[38px] rounded-lg"
              onChange={(event) => onChange({ from: event.target.value, to })}
              type="date"
              value={from}
            />
          </label>
          <label className="flex flex-col gap-1.5 text-[13px] font-medium">
            To
            <Input
              className="h-[38px] rounded-lg"
              onChange={(event) => onChange({ from, to: event.target.value })}
              type="date"
              value={to}
            />
          </label>
          {error ? (
            <p className="text-xs text-bad" role="alert">
              {error}
            </p>
          ) : null}
          {active ? (
            <Button
              className="h-[30px] rounded-[7px] text-xs"
              onClick={() => onChange({ from: "", to: "" })}
              type="button"
              variant="ghost"
            >
              Clear dates
            </Button>
          ) : null}
        </div>
      </PopoverContent>
    </Popover>
  )
}

export { DateRangePopover }
