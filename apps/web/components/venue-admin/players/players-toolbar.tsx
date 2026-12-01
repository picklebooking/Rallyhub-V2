"use client"

import { Search } from "lucide-react"

import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@workspace/ui/components/input-group"

import { ComingSoon, UnderlineTabs } from "@/components/venue-admin/ui"

type PlayerSegment = "all" | "frequent" | "recent" | "top"

const SEGMENTS = [
  { value: "all", label: "All" },
  { value: "frequent", label: "Frequent", disabled: true },
  { value: "recent", label: "Recent 30d", disabled: true },
  { value: "top", label: "Top spenders", disabled: true },
] as const satisfies readonly {
  value: PlayerSegment
  label: string
  disabled?: boolean
}[]

/** Search and segment tabs above the players table; both unbacked for now. */
function PlayersToolbar(): React.JSX.Element {
  return (
    <>
      <div className="flex flex-wrap items-center gap-3 px-5 pt-4 pb-2">
        <ComingSoon className="min-w-60 flex-1">
          <InputGroup className="h-[38px] rounded-lg border-border bg-card">
            <InputGroupAddon>
              <Search aria-hidden="true" />
            </InputGroupAddon>
            <InputGroupInput
              aria-label="Search players"
              disabled
              placeholder="Search by name or email"
              type="search"
            />
          </InputGroup>
        </ComingSoon>
      </div>
      <div className="px-3">
        <UnderlineTabs<PlayerSegment>
          label="Player segment"
          onChange={() => undefined}
          tabs={SEGMENTS}
          value="all"
        />
      </div>
    </>
  )
}

export { PlayersToolbar }
