import dynamic from "next/dynamic"
import type { PublicVenue } from "@workspace/shared"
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

const SECTION_TITLE =
  "font-heading text-[26px] leading-tight font-semibold tracking-[-0.02em] md:text-3xl"

function VenueAbout({ venue }: { venue: PublicVenue }) {
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <h2 className={SECTION_TITLE}>About the venue</h2>
      {venue.description ? (
        <p className="max-w-[62ch] text-base leading-relaxed text-muted-foreground md:text-[17px]">
          {venue.description}
        </p>
      ) : null}
    </div>
  )
}

function VenueLocation({ venue }: { venue: PublicVenue }) {
  const { latitude, longitude } = venue
  const hasPin = latitude !== null && longitude !== null
  const address = [venue.address, venue.city].filter(Boolean).join(", ")
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <h2 className={SECTION_TITLE}>Location and contact</h2>
      <div className="flex min-w-0 flex-col gap-4 rounded-3xl border border-border bg-card p-4 md:p-5">
        {hasPin ? (
          <VenueMap
            latitude={latitude}
            longitude={longitude}
            name={venue.name}
          />
        ) : null}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="grid min-w-0 gap-1">
            {address ? (
              <p className="font-semibold">{address}</p>
            ) : (
              <p className="text-sm text-muted-foreground">
                Address not provided.
              </p>
            )}
            {venue.phone ? (
              <a
                className="min-h-11 content-center self-start rounded-md text-sm font-semibold text-primary outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/50"
                href={`tel:${venue.phone.replace(/[^+\d]/g, "")}`}
              >
                {venue.phone}
              </a>
            ) : null}
          </div>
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
          ) : null}
        </div>
      </div>
    </div>
  )
}

export { SECTION_TITLE, VenueAbout, VenueLocation }
