import { Search } from "lucide-react"

import { ComingSoonBadge } from "@/components/venue-admin/ui"
import type { VisibilityFilter } from "@/components/venue-admin/open-play/open-play-model"

type OpenPlayToolbarProps = {
  search: string
  onSearchChange: (value: string) => void
  visibility: VisibilityFilter
  onVisibilityChange: (value: VisibilityFilter) => void
}

const SELECT_CLASS =
  "h-[38px] w-40 rounded-lg border border-border bg-card px-3 text-sm outline-none focus-visible:border-primary focus-visible:ring-3 focus-visible:ring-ring/40"

function OpenPlayToolbar({
  search,
  onSearchChange,
  visibility,
  onVisibilityChange,
}: OpenPlayToolbarProps): React.JSX.Element {
  return (
    <div className="flex flex-wrap items-center gap-3 px-5 py-4">
      <label className="flex h-[38px] min-w-60 flex-1 items-center gap-2 rounded-lg border border-border bg-card px-3 text-subtle focus-within:border-primary focus-within:ring-3 focus-within:ring-ring/40">
        <Search aria-hidden="true" className="size-[15px]" />
        <input
          aria-label="Search games"
          className="min-w-0 flex-1 bg-transparent text-foreground outline-none placeholder:text-subtle"
          onChange={(event) => onSearchChange(event.target.value)}
          placeholder="Search host or court"
          type="search"
          value={search}
        />
      </label>
      <div className="flex items-center gap-2">
        <select
          aria-disabled="true"
          aria-label="Skill level"
          className={`${SELECT_CLASS} opacity-60`}
          disabled
        >
          <option>All levels</option>
        </select>
        <ComingSoonBadge />
      </div>
      <select
        aria-label="Visibility"
        className={SELECT_CLASS}
        onChange={(event) =>
          onVisibilityChange(event.target.value as VisibilityFilter)
        }
        value={visibility}
      >
        <option value="all">All visibility</option>
        <option value="public">Public list</option>
        <option value="link">Link only</option>
      </select>
    </div>
  )
}

export { OpenPlayToolbar }
