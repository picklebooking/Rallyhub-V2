"use client"

import { RiCheckLine, RiExpandUpDownLine } from "@remixicon/react"

import { Button } from "@workspace/ui/components/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@workspace/ui/components/dropdown-menu"
import { Skeleton } from "@workspace/ui/components/skeleton"

import { useSelectedVenue } from "@/components/venue-admin/shell/use-selected-venue"

const BOX =
  "flex min-h-14 w-full items-center justify-between gap-2 rounded-[14px] border border-hero-foreground/15 bg-hero-foreground/5 px-3.5 py-2 text-left text-hero-foreground"

function VenueName({ name }: { name: string }) {
  return (
    <span className="flex min-w-0 flex-col">
      <span className="text-xs font-medium tracking-wide text-hero-muted">
        Venue
      </span>
      <span className="truncate text-[15px] font-semibold">{name}</span>
    </span>
  )
}

function VenueSwitcher() {
  const { venues, venue, setVenueId, isPending } = useSelectedVenue()

  if (isPending) return <Skeleton className="h-14 w-full rounded-[14px] bg-hero-foreground/10" />
  if (!venue) return null
  if (venues.length < 2)
    return (
      <div className={BOX}>
        <VenueName name={venue.name} />
      </div>
    )

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          aria-label={`Venue: ${venue.name}. Change venue`}
          className={`${BOX} h-auto hover:bg-hero-foreground/10 hover:text-hero-foreground`}
          type="button"
          variant="ghost"
        >
          <VenueName name={venue.name} />
          <RiExpandUpDownLine aria-hidden="true" className="size-4 shrink-0 text-hero-muted" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="site-theme w-64 font-workspace">
        {venues.map((v) => (
          <DropdownMenuItem key={v.id} onSelect={() => setVenueId(v.id)}>
            <span className="min-w-0 flex-1 truncate">{v.name}</span>
            {v.id === venue.id ? <RiCheckLine aria-hidden="true" /> : null}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

export { VenueSwitcher }
