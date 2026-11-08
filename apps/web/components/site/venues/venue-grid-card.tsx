import Link from "next/link"
import { RiHeartLine } from "@remixicon/react"

import type { SampleVenue } from "@/lib/venues/sample-venues"
import { CourtArt } from "@/components/site/shell/court-art"

function VenueGridCard({ venue }: { venue: SampleVenue }) {
  return (
    <Link
      className="group flex flex-col gap-3 rounded-[22px] outline-none focus-visible:ring-3 focus-visible:ring-ring/50 max-md:gap-2.5"
      href={`/venues/${venue.id}`}
    >
      <div className="relative">
        <CourtArt className="h-[190px] rounded-[22px] md:h-[210px]" tone={venue.tone} variant="grid" />
        <span className="bg-background text-foreground absolute top-3 left-3 rounded-full px-2.5 py-1.5 text-xs font-bold">
          {venue.todaysSlots.length} open today
        </span>
        <span
          aria-hidden="true"
          className="bg-background text-foreground absolute top-2 right-2 flex size-10 items-center justify-center rounded-full md:top-2.5 md:right-2.5 md:size-9"
        >
          <RiHeartLine className="size-[18px]" />
        </span>
      </div>
      <div className="flex justify-between gap-2 px-0.5 md:px-1">
        <span className="font-heading text-[19px] leading-tight font-extrabold group-hover:underline">{venue.name}</span>
        <span className="text-sm font-bold whitespace-nowrap">
          ₱{venue.pricePerHour.toLocaleString("en-PH")}
          <span className="text-muted-foreground font-medium">/hr</span>
        </span>
      </div>
      <span className="text-muted-foreground -mt-1.5 px-0.5 text-[13px] md:-mt-2 md:px-1 md:text-sm">
        {venue.area} · {venue.courtBadge}
      </span>
      <div className="flex gap-1.5 overflow-x-auto px-0.5 md:flex-wrap md:px-1">
        {venue.todaysSlots.map((slot) => (
          <span
            className="bg-secondary text-secondary-foreground shrink-0 rounded-[10px] px-3 py-[9px] text-[13px] font-bold md:py-2"
            key={slot}
          >
            {slot}
          </span>
        ))}
      </div>
    </Link>
  )
}

export { VenueGridCard }
