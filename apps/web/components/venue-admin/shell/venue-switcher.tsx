"use client"

import { CheckIcon, ChevronDownIcon } from "lucide-react"

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@workspace/ui/components/dropdown-menu"
import { Skeleton } from "@workspace/ui/components/skeleton"

import { useSelectedVenue } from "@/components/venue-admin/shell/use-selected-venue"
import { initialsOf } from "@/components/venue-admin/ui/avatar-initials"

const BOX =
  "mb-2 flex w-full items-center gap-2.5 rounded-[10px] border border-border bg-surface-2 px-2.5 py-[9px] text-left"

function VenueLabel({ name }: { name: string }): React.JSX.Element {
  return (
    <>
      <span
        aria-hidden="true"
        className="grid size-8 shrink-0 place-items-center rounded-lg bg-primary font-heading text-[13px] font-semibold text-primary-foreground"
      >
        {initialsOf(name)}
      </span>
      <span className="min-w-0 flex-1">
        <b className="block truncate text-[13px] leading-[1.2] font-semibold">
          {name}
        </b>
      </span>
    </>
  )
}

function VenueSwitcher(): React.JSX.Element | null {
  const { venues, venue, setVenueId, isPending } = useSelectedVenue()

  if (isPending) return <Skeleton className="mb-2 h-[52px] w-full rounded-[10px]" />
  if (!venue) return null
  if (venues.length < 2)
    return (
      <div className={BOX}>
        <VenueLabel name={venue.name} />
      </div>
    )

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label={`Venue: ${venue.name}. Change venue`}
        className={`${BOX} cursor-pointer outline-none focus-visible:ring-3 focus-visible:ring-ring/40`}
        type="button"
      >
        <VenueLabel name={venue.name} />
        <ChevronDownIcon aria-hidden="true" className="size-[15px] shrink-0" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="site-theme w-64 font-workspace">
        {venues.map((v) => (
          <DropdownMenuItem key={v.id} onSelect={() => setVenueId(v.id)}>
            <span className="min-w-0 flex-1 truncate">{v.name}</span>
            {v.id === venue.id ? <CheckIcon aria-label="Selected" /> : null}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

export { VenueSwitcher }
