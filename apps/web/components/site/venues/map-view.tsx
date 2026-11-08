"use client"

import { useState } from "react"
import Link from "next/link"
import { RiCloseLine } from "@remixicon/react"

import { cn } from "@workspace/ui/lib/utils"

import { CourtArt } from "@/components/site/shell/court-art"
import { RallyHubLogo } from "@/components/site/shell/logo"
import type { SampleVenue } from "@/lib/venues/sample-venues"

type MapPill = { label: string; onRemove: () => void }

type MapViewProps = {
  venues: SampleVenue[]
  /** Active filters, each removable. */
  pills?: MapPill[]
  /** Link back to the grid with the current filters and no `view`. */
  gridHref: string
}

/** "The Baseline Club" -> "Baseline". */
function shortName(name: string): string {
  return name.replace(/^The\s+/i, "").split(" ")[0] ?? name
}

function peso(amount: number): string {
  return `₱${amount.toLocaleString("en-PH")}`
}

function MapView({ venues, pills = [], gridHref }: MapViewProps) {
  const [activeId, setActiveId] = useState<string | null>(null)
  // Fall back to the first result when nothing is active or the active venue was filtered out.
  const selectedId = venues.some((v) => v.id === activeId) ? activeId : (venues[0]?.id ?? null)
  const count = venues.length

  return (
    <div className="site-theme bg-background text-foreground flex min-h-svh flex-col font-sans">
      <header className="border-border bg-background flex min-h-[72px] flex-wrap items-center gap-3 border-b px-4 py-3 md:gap-4 md:px-6 md:py-0">
        <Link aria-label="RallyHub home" className="rounded-md outline-none focus-visible:ring-3 focus-visible:ring-ring/50" href="/">
          <RallyHubLogo className="max-md:[&>span]:hidden" />
        </Link>
        <div aria-label="Active filters" className="flex min-w-0 flex-1 gap-2 overflow-x-auto max-md:order-last max-md:basis-full" role="group">
          {pills.length > 0 ? (
            pills.map((pill) => (
              <button
                aria-label={`Remove filter ${pill.label}`}
                className="bg-blue-soft text-blue-soft-foreground border-primary flex min-h-11 shrink-0 items-center gap-1.5 rounded-full border px-3.5 text-sm font-semibold outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
                key={pill.label}
                onClick={pill.onRemove}
                type="button"
              >
                {pill.label}
                <RiCloseLine aria-hidden="true" className="size-4" />
              </button>
            ))
          ) : (
            <span className="text-muted-foreground flex min-h-11 items-center text-sm">No filters applied</span>
          )}
        </div>
        <Link
          className="border-input hover:bg-muted ml-auto flex items-center min-h-11 rounded-full border px-4 text-sm font-semibold outline-none transition-colors focus-visible:ring-3 focus-visible:ring-ring/50"
          href={gridHref}
          scroll={false}
        >
          Grid view
        </Link>
      </header>

      <div className="flex min-h-0 flex-1 flex-wrap">
        <section className="box-border flex min-w-0 flex-[1_1_520px] flex-col gap-3.5 p-4 md:max-w-[640px] md:p-6">
          <div className="flex flex-col gap-1 pb-1">
            <h1 className="font-heading text-2xl font-extrabold tracking-[-0.8px] md:text-[30px]">
              {count} {count === 1 ? "venue" : "venues"} with courts open tonight
            </h1>
            <span className="text-muted-foreground text-sm">Hover a venue to find it on the map</span>
          </div>
          {count === 0 ? (
            <p className="text-muted-foreground border-border rounded-[22px] border border-dashed p-6 text-sm">
              No venues match these filters. Remove a filter above to see more.
            </p>
          ) : null}
          {venues.map((venue) => {
            const selected = venue.id === selectedId
            return (
              <Link
                className={cn(
                  "flex items-center gap-4 rounded-[22px] outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
                  // Board: 2px primary border when selected, 1px otherwise (padding offsets the width so nothing shifts).
                  selected ? "border-primary bg-blue-soft border-2 p-3" : "border-border bg-background hover:bg-muted border p-[13px]",
                )}
                href={`/venues/${venue.id}`}
                key={venue.id}
                onFocus={() => setActiveId(venue.id)}
                onMouseEnter={() => setActiveId(venue.id)}
              >
                <CourtArt variant="flat" className="size-[120px] shrink-0 rounded-2xl max-md:size-24" tone={venue.tone} />
                <span className="flex min-w-0 flex-1 flex-col gap-1.5">
                  <span className="font-heading text-lg font-extrabold">{venue.name}</span>
                  <span className="text-muted-foreground text-sm">
                    {venue.area} · {venue.courtBadge}
                  </span>
                  <span className="flex flex-wrap gap-1.5">
                    {venue.todaysSlots.map((slot) => (
                      <span className="bg-secondary text-secondary-foreground rounded-[9px] px-2.5 py-[7px] text-xs font-bold" key={slot}>
                        {slot}
                      </span>
                    ))}
                  </span>
                  <span className="text-sm font-bold">
                    {peso(venue.pricePerHour)}
                    <span className="text-muted-foreground font-medium"> / hour</span>
                  </span>
                </span>
              </Link>
            )
          })}
        </section>

        <div
          className="bg-map-land border-border relative order-first h-[420px] flex-[1_1_480px] overflow-hidden md:order-none md:h-auto md:min-h-[900px] md:border-l"
        >
          <div aria-hidden="true" className="bg-map-water absolute top-0 -right-[10%] h-full w-[42%]" />
          <div aria-hidden="true" className="bg-background absolute top-[38%] -left-[10%] h-4 w-[130%] -rotate-[14deg]" />
          <div aria-hidden="true" className="bg-background absolute -top-[10%] left-[34%] h-[130%] w-3 rotate-[16deg]" />
          <div aria-hidden="true" className="bg-background absolute top-[70%] -left-[5%] h-2.5 w-[80%] rotate-6" />
          <div aria-hidden="true" className="bg-map-park absolute top-[10%] left-[10%] h-[90px] w-[120px] rounded-[20px]" />
          {venues.map((venue) => {
            const active = venue.id === selectedId
            return (
              <button
                aria-label={`${venue.name}, ${peso(venue.pricePerHour)} per hour`}
                aria-pressed={active}
                className={cn(
                  "absolute z-10 min-h-11 rounded-full px-3.5 text-[13px] font-bold whitespace-nowrap shadow-lg outline-none transition-transform focus-visible:ring-3 focus-visible:ring-ring",
                  active ? "bg-coral text-coral-foreground z-20 scale-[1.12]" : "bg-background text-foreground",
                )}
                key={venue.id}
                onClick={() => setActiveId(venue.id)}
                onFocus={() => setActiveId(venue.id)}
                onMouseEnter={() => setActiveId(venue.id)}
                style={{ left: `${venue.mapX}%`, top: `${venue.mapY}%` }}
                type="button"
              >
                {peso(venue.pricePerHour)}
                {active ? ` · ${shortName(venue.name)}` : null}
              </button>
            )
          })}
        </div>
      </div>
    </div>
  )
}

export { MapView }
export type { MapPill }
