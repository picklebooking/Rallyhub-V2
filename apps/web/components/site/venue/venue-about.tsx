import { RiPhoneLine } from "@remixicon/react"

import { mapsSearchUrl } from "@/lib/venues/maps"
import { PillLink } from "@/components/site/shell/pill-link"
import type { VenueDetails } from "@/lib/venues/sample-venue-details"

/** Stroke paths from the board's amenity icons. */
const ICONS = {
  park: "M5 21V4h8a5 5 0 0 1 0 10H5",
  ac: "M12 2v20M4 6l16 12M20 6L4 18",
  shower: "M4 20V9a5 5 0 0 1 10 0M14 9h6M16 13v1M19 13v1M17 16v1",
  lock: "M6 11h12v10H6zM8 11V7a4 4 0 0 1 8 0v4",
  paddle: "M14 4a6 6 0 0 1 0 12l-6 6-2-2 6-6A6 6 0 0 1 14 4z",
  cup: "M5 8h12v6a6 6 0 0 1-12 0zM17 10h2a2 2 0 0 1 0 4h-2",
  water: "M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11z",
  wifi: "M2 9a15 15 0 0 1 20 0M5.5 12.5a10 10 0 0 1 13 0M9 16a5 5 0 0 1 6 0M12 19.5h.01",
  check: "M5 12.5l4.5 4.5L19 7.5",
} as const

function iconFor(label: string): string {
  const l = label.toLowerCase()
  if (/\b(ac|air|climate)\b/.test(l)) return ICONS.ac
  if (l.includes("parking")) return ICONS.park
  if (l.includes("shower")) return ICONS.shower
  if (l.includes("locker")) return ICONS.lock
  if (l.includes("paddle") || l.includes("pro shop")) return ICONS.paddle
  if (/coffee|drink|matcha|food|lounge/.test(l)) return ICONS.cup
  if (/water|hydrat/.test(l)) return ICONS.water
  if (/wifi|wi-fi/.test(l)) return ICONS.wifi
  return ICONS.check
}

function AmenityIcon({ label }: { label: string }) {
  return (
    <svg aria-hidden="true" className="size-[18px]" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" viewBox="0 0 24 24">
      <path d={iconFor(label)} />
    </svg>
  )
}

function VenueAbout({ details }: { details: VenueDetails }) {
  return (
    <div className="flex min-w-0 flex-col gap-7">
      {details.description ? (
        <div className="flex flex-col gap-3">
          <h2 className="font-heading text-3xl font-extrabold tracking-[-0.8px]">About the venue</h2>
          <p className="text-foreground/80 max-w-[680px] text-[17px] leading-[1.7]">{details.description}</p>
        </div>
      ) : null}
      {details.amenities.length > 0 ? (
        <div className="flex flex-col gap-3">
          <h3 className="font-heading text-xl font-extrabold">What&apos;s here</h3>
          <ul className="grid grid-cols-[repeat(auto-fill,minmax(200px,1fr))] gap-2.5">
            {details.amenities.map((a) => (
              <li className="border-border flex items-center gap-3 rounded-2xl border p-3.5 text-[15px] font-semibold" key={a}>
                <span className="bg-blue-soft text-primary flex size-9 shrink-0 items-center justify-center rounded-[10px]">
                  <AmenityIcon label={a} />
                </span>
                {a}
              </li>
            ))}
          </ul>
        </div>
      ) : null}
      {details.rules.length > 0 ? (
        <div className="flex flex-col gap-3">
          <h3 className="font-heading text-xl font-extrabold">Good to know</h3>
          <ul className="flex flex-col gap-3">
            {details.rules.map((r) => (
              <li className="text-foreground/80 flex gap-2.5 text-[15px] leading-normal" key={r}>
                <span aria-hidden="true" className="text-primary font-extrabold">
                  •
                </span>
                {r}
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  )
}

function MapTile({ className }: { className: string }) {
  return (
    <div aria-hidden="true" className={`bg-map-land relative overflow-hidden ${className}`}>
      <div className="bg-map-water absolute -top-[10%] -left-[12%] h-[38%] w-[46%] rounded-[40%_60%_55%_45%]" />
      <div className="bg-map-park absolute top-[12%] left-[8%] h-[70px] w-[110px] rounded-2xl max-md:hidden" />
      <div className="bg-card absolute top-[46%] -left-[10%] h-3 w-[130%] -rotate-12 md:h-3.5" />
      <div className="bg-card absolute -top-[10%] left-[40%] h-[130%] w-2.5 rotate-[20deg] md:w-3" />
      <span className="bg-coral border-card absolute top-[40%] left-1/2 -ml-[13px] size-[26px] -rotate-45 rounded-[50%_50%_50%_0] border-[3px] shadow-md md:-ml-[15px] md:size-[30px]" />
    </div>
  )
}

function Directions({ name, address, className }: { name: string; address: string; className?: string }) {
  return (
    <PillLink className={className} href={mapsSearchUrl(name, address)} rel="noopener noreferrer" target="_blank" tone="ink">
      Get directions
    </PillLink>
  )
}

function ContactRows({ details, phoneClass }: { details: VenueDetails; phoneClass: string }) {
  if (!details.phone && !details.instagramUrl) return null
  return (
    <div className="border-border flex flex-col gap-1 border-t pt-4 text-[15px]">
      <span className="font-heading mb-1 text-[17px] font-extrabold">Contact</span>
      {details.phone ? (
        <a className={phoneClass} href={`tel:${details.phone.replace(/[^+\d]/g, "")}`}>
          <RiPhoneLine aria-hidden="true" className="text-primary size-4" />
          {details.phone}
        </a>
      ) : null}
      {details.instagramUrl ? (
        <a className={phoneClass} href={details.instagramUrl} rel="noopener noreferrer" target="_blank">
          Instagram ↗
        </a>
      ) : null}
    </div>
  )
}

function HoursRows({ hours }: { hours: NonNullable<VenueDetails["hours"]> }) {
  return (
    <div className="border-border flex flex-col gap-2 border-t pt-4">
      <span className="font-heading text-[17px] font-extrabold">Opening hours</span>
      {hours.map((h) => (
        <span
          className={h.today ? "text-foreground flex justify-between text-sm font-bold" : "text-muted-foreground flex justify-between text-sm"}
          key={h.days}
        >
          <span>{h.days}{h.today ? " · today" : ""}</span>
          <span>{h.hours}</span>
        </span>
      ))}
    </div>
  )
}

const LINK_FOCUS = "flex min-h-10 items-center gap-2.5 rounded-md font-semibold outline-none focus-visible:ring-3 focus-visible:ring-ring/50"

function VenueLocation({ details, venueName }: { details: VenueDetails; venueName: string }) {
  return (
    <aside aria-label="Location" className="border-border min-w-0 overflow-hidden rounded-3xl border">
      <MapTile className="h-[260px]" />
      <div className="flex flex-col gap-[18px] p-5">
        <div className="flex flex-col gap-2.5">
          <span className="text-[15px] leading-normal">{details.address}</span>
          {details.gettingThere ? <span className="text-muted-foreground text-sm leading-normal">{details.gettingThere}</span> : null}
          <Directions address={details.address} name={venueName} className="min-h-12 text-[15px]" />
        </div>
        {details.hours && details.hours.length > 0 ? <HoursRows hours={details.hours} /> : null}
        <ContactRows details={details} phoneClass={LINK_FOCUS} />
      </div>
    </aside>
  )
}

function VenueAboutPhone({ details, venueName }: { details: VenueDetails; venueName: string }) {
  const hasInfo = details.description || details.amenities.length > 0 || details.rules.length > 0 || details.hours?.length || details.phone || details.instagramUrl
  return (
    <div className="flex flex-col gap-3 px-4 pt-4 pb-10">
      {hasInfo ? (
        <div className="border-border bg-card flex flex-col gap-4 rounded-[20px] border p-4">
          {details.description ? <p className="text-foreground/80 text-[15px] leading-[1.6]">{details.description}</p> : null}
          {details.amenities.length > 0 ? (
            <div className="border-border flex flex-col gap-2 border-t pt-3.5 first:border-t-0 first:pt-0">
              <span className="font-heading text-[17px] font-extrabold">Amenities</span>
              <ul className="flex flex-wrap gap-1.5">
                {details.amenities.map((a) => (
                  <li className="bg-surface-soft border-border rounded-full border px-3 py-2 text-[13px] font-semibold" key={a}>
                    {a}
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
          {details.rules.length > 0 ? (
            <div className="border-border flex flex-col gap-2 border-t pt-3.5">
              <span className="font-heading text-[17px] font-extrabold">Good to know</span>
              <ul className="flex flex-col gap-2">
                {details.rules.map((r) => (
                  <li className="text-foreground/80 flex gap-2.5 text-sm leading-normal" key={r}>
                    <span aria-hidden="true" className="text-primary font-extrabold">
                      •
                    </span>
                    {r}
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
          {details.hours && details.hours.length > 0 ? <HoursRows hours={details.hours} /> : null}
          <ContactRows details={details} phoneClass="text-primary flex min-h-9 items-center text-sm font-semibold" />
        </div>
      ) : null}
      <div className="border-border bg-card overflow-hidden rounded-[20px] border">
        <MapTile className="h-[180px]" />
        <div className="border-border flex flex-col gap-1 border-t p-4 pb-0 text-sm">
          <span className="leading-normal">{details.address}</span>
          {details.gettingThere ? <span className="text-muted-foreground leading-normal">{details.gettingThere}</span> : null}
        </div>
        <a
          className="flex min-h-[52px] items-center justify-center text-[15px] font-bold outline-none focus-visible:ring-3 focus-visible:ring-inset focus-visible:ring-ring/50"
          href={mapsSearchUrl(venueName, details.address)}
          rel="noopener noreferrer"
          target="_blank"
        >
          Get directions
        </a>
      </div>
    </div>
  )
}

export { VenueAbout, VenueAboutPhone, VenueLocation }
