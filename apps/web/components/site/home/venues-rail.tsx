import Link from "next/link"

import { CourtArt } from "@/components/site/shell/court-art"
import { SAMPLE_VENUES } from "@/lib/venues/sample-venues"

function VenuesRail() {
  return (
    <section className="flex flex-col gap-4 pt-10 md:mx-auto md:max-w-[1280px] md:gap-8 md:px-8 md:pt-24 md:pb-8">
      <div className="flex items-end justify-between gap-4 px-4 md:flex-wrap md:px-0">
        <h2 className="font-heading text-[30px] leading-none font-extrabold tracking-[-1px] md:text-[52px] md:tracking-[-1.5px]">Venues players love</h2>
        <Link className="text-primary md:text-foreground py-2 text-sm font-bold outline-none focus-visible:ring-3 focus-visible:ring-ring/50 md:py-3 md:text-[15px]" href="/venues">
          <span className="md:hidden">All&nbsp;→</span>
          <span className="hidden md:inline">Browse all venues →</span>
        </Link>
      </div>
      <div className="flex scroll-px-4 snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-1 md:grid md:grid-cols-[repeat(auto-fit,minmax(300px,1fr))] md:gap-5 md:overflow-visible md:px-0 md:pb-0">
        {SAMPLE_VENUES.slice(0, 3).map((v) => (
          <Link
            className="group flex w-[280px] flex-none snap-start flex-col gap-2.5 rounded-[22px] outline-none focus-visible:ring-3 focus-visible:ring-ring/50 md:w-auto md:gap-4 md:rounded-[28px]"
            href={`/venues/${v.id}`}
            key={v.id}
          >
            <div className="relative">
              <CourtArt className="h-[180px] rounded-[22px] md:h-60 md:rounded-[28px]" tone={v.tone} />
              {v.todaysSlots.length > 0 && (
                <span className="bg-card text-card-foreground absolute top-3 left-3 rounded-full px-2.5 py-1.5 text-xs font-bold md:top-4 md:left-4 md:px-3 md:py-2 md:text-[13px]">
                  {v.todaysSlots.length} <span className="max-md:hidden">slots </span>open today
                </span>
              )}
              <span aria-hidden="true" className="bg-ball border-ball-foreground absolute right-7 bottom-5 hidden size-[26px] rounded-full border-2 md:block" />
            </div>
            <div className="grid grid-cols-[1fr_auto] gap-x-3 gap-y-1 px-1">
              <span className="font-heading text-lg font-extrabold md:text-[22px]">{v.name}</span>
              <span className="text-[13px] font-bold whitespace-nowrap md:text-sm">
                <span className="hidden md:inline">from </span>₱{v.pricePerHour}/hr
              </span>
              <span className="text-muted-foreground col-span-2 text-[13px] md:col-span-1 md:text-sm">
                {v.area} · {v.courtBadge}
              </span>
            </div>
          </Link>
        ))}
      </div>
    </section>
  )
}

export { VenuesRail }
