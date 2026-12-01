"use client"
import { OpenPlayList } from "@/components/open-play/open-play-list"
function VenueOpenPlay({
  venueId,
  venueName,
}: {
  venueId: string
  venueName: string
}) {
  const params = new URLSearchParams({ venueId, venueName })
  return (
    <div className="flex flex-col gap-4">
      <h2 className="font-heading text-3xl font-extrabold tracking-normal">
        Open Play at this venue
      </h2>
      <p className="text-sm text-muted-foreground">
        Need just one spot? Join a session.
      </p>
      <OpenPlayList
        onVenueClick={() => {}}
        query={{ venueId, page: 1, pageSize: 2 }}
        viewAllHref={`/open-play?${params.toString()}`}
      />
    </div>
  )
}
export { VenueOpenPlay }
