"use client"

import { Search } from "lucide-react"

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@workspace/ui/components/select"

import { ComingSoon, SegmentedControl } from "@/components/venue-admin/ui"

const VIEW_OPTIONS = [
  { value: "list", label: "List" },
  { value: "board", label: "Board", disabled: true },
] as const

/** Search, category filter and List / Board view. None of it is backed yet. */
function SupportToolbar(): React.JSX.Element {
  return (
    <div className="flex flex-wrap items-center gap-3 px-5 py-4">
      <ComingSoon block className="min-w-60 flex-1">
        <label className="flex h-[38px] w-full items-center gap-2 rounded-lg border border-border bg-card px-3 text-subtle">
          <Search aria-hidden="true" className="size-[15px]" />
          <input
            aria-disabled="true"
            aria-label="Search tickets"
            className="min-w-0 flex-1 bg-transparent text-foreground outline-none placeholder:text-subtle"
            disabled
            placeholder="Search subject or ticket number"
            type="search"
          />
        </label>
      </ComingSoon>
      <ComingSoon>
        <Select disabled value="all">
          <SelectTrigger
            aria-label="Category"
            className="h-[38px] w-[170px] rounded-lg border-border bg-card disabled:opacity-100"
          >
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All categories</SelectItem>
          </SelectContent>
        </Select>
      </ComingSoon>
      <SegmentedControl
        label="Ticket view"
        onChange={() => undefined}
        options={VIEW_OPTIONS}
        value="list"
      />
    </div>
  )
}

export { SupportToolbar }
