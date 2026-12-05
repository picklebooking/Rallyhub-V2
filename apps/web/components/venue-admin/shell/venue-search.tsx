"use client"

import { useEffect, useId, useMemo, useState } from "react"
import { useRouter } from "next/navigation"
import { SearchIcon } from "lucide-react"

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@workspace/ui/components/dialog"
import { cn } from "@workspace/ui/lib/utils"

import {
  NAV_GROUPS,
  SETTINGS_ITEM,
  SUPPORT_ITEM,
  type NavItem,
} from "@/components/venue-admin/shell/nav-config"
import { useSelectedVenue } from "@/components/venue-admin/shell/use-selected-venue"
import { withVenueParam } from "@/lib/venue-admin/selected-venue"

type SearchEntry = { item: NavItem; group: string }

const ENTRIES: SearchEntry[] = [
  ...NAV_GROUPS.flatMap((g) =>
    g.items.map((item) => ({ item, group: g.heading }))
  ),
  { item: SUPPORT_ITEM, group: "Help" },
  { item: SETTINGS_ITEM, group: "Account" },
]

function matches(entry: SearchEntry, query: string): boolean {
  const q = query.trim().toLowerCase()
  if (!q) return true
  return (
    entry.item.label.toLowerCase().includes(q) ||
    entry.group.toLowerCase().includes(q)
  )
}

/** Jump-to-page palette over the dashboard's sidebar destinations, opened from the topbar. */
function VenueSearch({ className }: { className?: string }): React.JSX.Element {
  const router = useRouter()
  const { venue, venues } = useSelectedVenue()
  const listId = useId()
  const [query, setQuery] = useState("")
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(0)

  const results = useMemo(
    () => ENTRIES.filter((entry) => matches(entry, query)),
    [query]
  )

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      const typing =
        event.target instanceof HTMLElement &&
        (event.target.isContentEditable ||
          ["INPUT", "TEXTAREA", "SELECT"].includes(event.target.tagName))
      if (
        ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") ||
        (event.key === "/" && !typing)
      ) {
        event.preventDefault()
        setOpen(true)
      }
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [])

  function onOpenChange(next: boolean) {
    setOpen(next)
    if (next) {
      setQuery("")
      setActive(0)
    }
  }

  function go(entry: SearchEntry | undefined) {
    if (!entry) return
    router.push(withVenueParam(entry.item.path, venue?.id, venues.length))
    setOpen(false)
  }

  function onKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault()
      if (!results.length) return
      const step = event.key === "ArrowDown" ? 1 : -1
      setActive((i) => (i + step + results.length) % results.length)
    } else if (event.key === "Enter") {
      event.preventDefault()
      go(results[active])
    }
  }

  const activeId = results[active] ? `${listId}-${active}` : undefined

  return (
    <Dialog onOpenChange={onOpenChange} open={open}>
      <DialogTrigger asChild>
        <button
          aria-label="Search dashboard pages"
          className={cn(
            "flex h-9 items-center gap-2 rounded-lg border border-border bg-surface-2 px-2.5 text-left text-[13px] text-subtle outline-none hover:border-ring/40 focus-visible:ring-3 focus-visible:ring-ring/40",
            className
          )}
          type="button"
        >
          <SearchIcon aria-hidden="true" className="size-[15px] shrink-0" />
          <span className="min-w-0 flex-1 truncate">
            Search pages: bookings, courts, payments
          </span>
          <kbd className="hidden rounded border border-border px-1.5 text-[11px] lg:inline">
            /
          </kbd>
        </button>
      </DialogTrigger>
      <DialogContent
        className="site-theme font-workspace gap-0 overflow-hidden p-0 sm:max-w-lg"
        showCloseButton={false}
      >
        <DialogTitle className="sr-only">Search dashboard pages</DialogTitle>
        <DialogDescription className="sr-only">
          Type to filter pages, use the arrow keys to choose, and press Enter to
          open one.
        </DialogDescription>
        <div className="flex items-center gap-2.5 border-b border-border px-4">
          <SearchIcon
            aria-hidden="true"
            className="size-4 shrink-0 text-subtle"
          />
          <input
            aria-activedescendant={activeId}
            aria-autocomplete="list"
            aria-controls={listId}
            aria-label="Search dashboard pages"
            autoFocus
            className="h-12 min-w-0 flex-1 bg-transparent text-[15px] text-foreground outline-none placeholder:text-subtle"
            onChange={(event) => {
              setQuery(event.target.value)
              setActive(0)
            }}
            onKeyDown={onKeyDown}
            placeholder="Search pages..."
            role="combobox"
            aria-expanded="true"
            value={query}
          />
        </div>
        <ul
          className="max-h-[min(22rem,60svh)] overflow-y-auto p-2"
          id={listId}
          role="listbox"
        >
          {results.length === 0 ? (
            <li className="px-3 py-8 text-center text-[13px] text-muted-foreground">
              No pages match &ldquo;{query.trim()}&rdquo;
            </li>
          ) : (
            results.map((entry, index) => {
              const Icon = entry.item.icon
              return (
                <li
                  aria-selected={index === active}
                  className={cn(
                    "flex cursor-pointer items-center gap-3 rounded-lg px-3 py-2.5 text-[14px] font-medium",
                    index === active
                      ? "bg-tray text-foreground"
                      : "text-muted-foreground"
                  )}
                  id={`${listId}-${index}`}
                  key={entry.item.path}
                  onClick={() => go(entry)}
                  onMouseEnter={() => setActive(index)}
                  role="option"
                >
                  <Icon aria-hidden="true" className="size-4 shrink-0" />
                  <span className="flex-1 truncate">{entry.item.label}</span>
                  <span className="text-xs text-subtle">{entry.group}</span>
                </li>
              )
            })
          )}
        </ul>
      </DialogContent>
    </Dialog>
  )
}

export { VenueSearch }
