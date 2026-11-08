"use client"

import { useState } from "react"
import Link from "next/link"

import { Checkbox } from "@workspace/ui/components/checkbox"
import { cn } from "@workspace/ui/lib/utils"

type FilterPanelProps = {
  layout: "sidebar" | "drawer"
  typeOptions: string[]
  amenityOptions: string[]
  selectedTypes: string[]
  selectedAmenities: string[]
  onToggleType: (value: string) => void
  onToggleAmenity: (value: string) => void
}

const AMENITY_PREVIEW = 6

function toggled(list: string[], value: string): boolean {
  return list.includes(value)
}

function ChipToggle({ label, on, onClick }: { label: string; on: boolean; onClick: () => void }) {
  return (
    <button
      aria-pressed={on}
      className={cn(
        "min-h-11 rounded-full border px-3.5 text-sm font-semibold transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
        on ? "bg-ink text-ink-foreground border-ink" : "bg-background text-foreground border-input hover:bg-muted",
      )}
      onClick={onClick}
      type="button"
    >
      {label}
    </button>
  )
}

function CheckRow({ label, on, onClick }: { label: string; on: boolean; onClick: () => void }) {
  return (
    <label className="flex min-h-8 cursor-pointer items-center gap-2.5 text-[15px]">
      <Checkbox className="bg-background border-faint-foreground size-[18px] rounded-[4px] data-[state=checked]:border-primary data-[state=checked]:bg-primary" checked={on} onCheckedChange={onClick} />
      {label}
    </label>
  )
}

function FilterGroup({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-3 max-md:gap-2.5">
      <span className="text-[15px] font-bold max-md:text-sm">{title}</span>
      {children}
    </div>
  )
}

function FilterPanel({
  layout,
  typeOptions,
  amenityOptions,
  selectedTypes,
  selectedAmenities,
  onToggleType,
  onToggleAmenity,
}: FilterPanelProps) {
  const [showAllAmenities, setShowAllAmenities] = useState(false)
  const drawer = layout === "drawer"
  const visibleAmenities = drawer || showAllAmenities ? amenityOptions : amenityOptions.slice(0, AMENITY_PREVIEW)

  return (
    <>
      {typeOptions.length > 0 ? (
        <FilterGroup title="Court type">
          {drawer ? (
            <div className="flex flex-wrap gap-2">
              {typeOptions.map((t) => <ChipToggle key={t} label={t} on={toggled(selectedTypes, t)} onClick={() => onToggleType(t)} />)}
            </div>
          ) : (
            typeOptions.map((t) => <CheckRow key={t} label={t} on={toggled(selectedTypes, t)} onClick={() => onToggleType(t)} />)
          )}
        </FilterGroup>
      ) : null}
      {amenityOptions.length > 0 ? (
        <FilterGroup title="Amenities">
          {drawer ? (
            <div className="flex flex-wrap gap-2">
              {visibleAmenities.map((a) => <ChipToggle key={a} label={a} on={toggled(selectedAmenities, a)} onClick={() => onToggleAmenity(a)} />)}
            </div>
          ) : (
            <>
              {visibleAmenities.map((a) => <CheckRow key={a} label={a} on={toggled(selectedAmenities, a)} onClick={() => onToggleAmenity(a)} />)}
              {amenityOptions.length > AMENITY_PREVIEW ? (
                <button
                  aria-expanded={showAllAmenities}
                  className="text-primary min-h-8 self-start text-sm font-bold outline-none focus-visible:underline"
                  onClick={() => setShowAllAmenities((v) => !v)}
                  type="button"
                >
                  {showAllAmenities ? "Show fewer" : `Show all ${amenityOptions.length}`}
                </button>
              ) : null}
            </>
          )}
        </FilterGroup>
      ) : null}
    </>
  )
}

function SoloCard() {
  return (
    <div className="bg-secondary flex flex-col gap-2 rounded-[20px] p-[18px]">
      <span className="font-heading text-lg font-extrabold">Playing solo?</span>
      <span className="text-muted-foreground text-sm leading-normal">Join an Open Play session instead of booking a whole court.</span>
      <Link className="text-primary inline-flex min-h-11 items-center text-sm font-bold outline-none focus-visible:underline" href="/open-play">
        Browse Open Play →
      </Link>
    </div>
  )
}

export { FilterPanel, SoloCard }
