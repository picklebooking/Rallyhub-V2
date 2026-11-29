"use client"
import { useState } from "react"
import { OpenPlayList } from "@/components/open-play/open-play-list"
function VenueOpenPlay({ venueId }: { venueId: string }) {
  const [page, setPage] = useState(1)
  return (
    <div className="flex flex-col gap-4">
      <h2 className="font-heading text-3xl font-extrabold tracking-normal">
        Open Play at this venue
      </h2>
      <p className="text-sm text-muted-foreground">
        Need just one spot? Join a session.
      </p>
      <OpenPlayList
        onPageChange={setPage}
        onVenueClick={() => {}}
        query={{ venueId, page }}
      />
    </div>
  )
}
export { VenueOpenPlay }
