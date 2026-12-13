"use client"

import type { PlayersTab } from "@workspace/shared"
import { Search } from "lucide-react"

import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@workspace/ui/components/input-group"

import { UnderlineTabs } from "@/components/venue-admin/ui"

const TABS = [
  { value: "all", label: "All" },
  { value: "frequent", label: "Frequent" },
  { value: "recent", label: "Recent 30d" },
  { value: "top", label: "Top spenders" },
] as const satisfies readonly { value: PlayersTab; label: string }[]

function PlayersToolbar({
  search,
  onSearch,
  tab,
  onTab,
}: {
  search: string
  onSearch: (value: string) => void
  tab: PlayersTab
  onTab: (value: PlayersTab) => void
}): React.JSX.Element {
  return (
    <>
      <div className="flex flex-wrap items-center gap-3 px-5 pt-4 pb-2">
        <InputGroup className="h-[38px] min-w-60 flex-1 rounded-lg border-border bg-card">
          <InputGroupAddon>
            <Search aria-hidden="true" />
          </InputGroupAddon>
          <InputGroupInput
            aria-label="Search players"
            maxLength={100}
            onChange={(event) => onSearch(event.target.value)}
            placeholder="Search by name, email or phone"
            type="search"
            value={search}
          />
        </InputGroup>
      </div>
      <div className="px-3">
        <UnderlineTabs<PlayersTab>
          label="Player segment"
          onChange={onTab}
          tabs={TABS}
          value={tab}
        />
      </div>
    </>
  )
}

export { PlayersToolbar }
