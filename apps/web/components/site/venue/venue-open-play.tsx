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
    // Ticket notches paint the surface behind the cards; the venue page sits
    // on background at every width (see venue-page.tsx).
    <div className="flex flex-col gap-4 [--ticket-ground:var(--background)]">
      <h2 className="font-heading text-[26px] leading-tight font-semibold tracking-[-0.02em] md:text-3xl">
        Open Play at this venue
      </h2>
      <p className="text-sm text-muted-foreground">
        Need just one spot? Join a session.
      </p>
      <OpenPlayList
        linkFullGames={false}
        query={{ venueId, page: 1, pageSize: 2 }}
        viewAllHref={`/open-play?${params.toString()}`}
      />
    </div>
  )
}
export { VenueOpenPlay }
