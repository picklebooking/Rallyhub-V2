import dynamic from "next/dynamic"
import type { PublicVenue } from "@workspace/shared"
import { Badge } from "@workspace/ui/components/badge"
import { Skeleton } from "@workspace/ui/components/skeleton"
import { mapsDirectionsUrl, mapsSearchUrl } from "@/lib/venues/maps"
import { PillLink } from "@/components/site/shell/pill-link"

// Leaflet reads `window` on import, so the map never renders on the server.
const VenueMap = dynamic(
  () =>
    import("@/components/site/map/venue-map").then((module) => module.VenueMap),
  {
    ssr: false,
    loading: () => <Skeleton className="h-56 rounded-2xl sm:h-64" />,
  }
)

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
      {venue.amenities.length > 0 ? (
        <div className="flex min-w-0 flex-col gap-3 pt-2">
          <h3 className="font-heading text-xl font-semibold">Amenities</h3>
          <ul aria-label="Venue amenities" className="flex flex-wrap gap-2">
            {venue.amenities.map((amenity) => (
              <li className="min-w-0 max-w-full" key={amenity}>
                <Badge
                  className="h-auto max-w-full px-3 py-1.5 text-sm whitespace-normal break-words"
                  variant="secondary"
                >
                  {amenity}
                </Badge>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  )
}
function VenueLocation({ venue }: { venue: PublicVenue }) {
  const { latitude, longitude } = venue
  const hasPin = latitude !== null && longitude !== null
  return (
    <aside
      aria-label="Location and contact"
      className="flex min-w-0 flex-col gap-4 rounded-3xl border border-border p-5"
    >
      <h2 className="font-heading text-xl font-extrabold">
        Location and contact
      </h2>
      {venue.address ? (
        <p>{[venue.address, venue.city].filter(Boolean).join(", ")}</p>
      ) : null}
      {hasPin ? (
        <VenueMap latitude={latitude} longitude={longitude} name={venue.name} />
      ) : null}
      {venue.address || hasPin ? (
        <PillLink
          href={
            hasPin
              ? mapsDirectionsUrl(latitude, longitude)
              : mapsSearchUrl(venue.name, venue.address ?? "")
          }
          rel="noopener noreferrer"
          target="_blank"
          tone="ink"
        >
          Get directions
        </PillLink>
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
