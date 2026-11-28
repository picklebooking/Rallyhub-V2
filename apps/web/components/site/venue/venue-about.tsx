import type { PublicVenue } from "@workspace/shared"
import { mapsSearchUrl } from "@/lib/venues/maps"
import { PillLink } from "@/components/site/shell/pill-link"

function VenueAbout({ venue }: { venue: PublicVenue }) {
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <h2 className="font-heading text-3xl font-extrabold tracking-normal">
        About the venue
      </h2>
      {venue.description ? (
        <p className="max-w-[680px] text-[17px] leading-relaxed text-muted-foreground">
          {venue.description}
        </p>
      ) : null}
      <p className="text-sm text-muted-foreground">
        Book {venue.minDurationHours}–{venue.maxDurationHours} hours per
        booking, up to {venue.horizonDays} days ahead. Times are shown in{" "}
        {venue.timezone}.
      </p>
    </div>
  )
}
function VenueLocation({ venue }: { venue: PublicVenue }) {
  return (
    <aside
      aria-label="Location and contact"
      className="flex min-w-0 flex-col gap-4 rounded-3xl border border-border p-5"
    >
      <h2 className="font-heading text-xl font-extrabold">
        Location and contact
      </h2>
      {venue.address ? (
        <>
          <p>{[venue.address, venue.city].filter(Boolean).join(", ")}</p>
          <PillLink
            href={mapsSearchUrl(venue.name, venue.address)}
            rel="noopener noreferrer"
            target="_blank"
            tone="ink"
          >
            Get directions
          </PillLink>
        </>
      ) : (
        <p className="text-sm text-muted-foreground">Address not provided.</p>
      )}
      {venue.phone ? (
        <a
          className="min-h-11 content-center rounded-md font-semibold text-primary focus-visible:ring-3 focus-visible:ring-ring/50"
          href={`tel:${venue.phone.replace(/[^+\d]/g, "")}`}
        >
          {venue.phone}
        </a>
      ) : null}
      {venue.email ? (
        <a
          className="min-h-11 content-center rounded-md font-semibold break-all text-primary focus-visible:ring-3 focus-visible:ring-ring/50"
          href={`mailto:${venue.email}`}
        >
          {venue.email}
        </a>
      ) : null}
    </aside>
  )
}
function VenueAboutPhone({ venue }: { venue: PublicVenue }) {
  return (
    <div className="flex flex-col gap-6 px-4 py-6">
      <VenueAbout venue={venue} />
      <VenueLocation venue={venue} />
    </div>
  )
}
export { VenueAbout, VenueAboutPhone, VenueLocation }
