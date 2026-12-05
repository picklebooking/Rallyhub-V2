"use client"

import Link from "next/link"
import { useState } from "react"
import type { ListOpenPlayQuery, OpenPlayListing } from "@workspace/shared"
import {
  Alert,
  AlertDescription,
  AlertTitle,
} from "@workspace/ui/components/alert"
import { Button } from "@workspace/ui/components/button"
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@workspace/ui/components/empty"

import { TICKET_ACTION_CLASS } from "@/components/open-play/open-play-card"
import { OpenPlayGridSkeleton } from "@/components/open-play/open-play-card-skeleton"
import { OpenPlayGames } from "@/components/open-play/open-play-games"
import { useOpenPlayListings } from "@/hooks/open-play/use-open-play-listings"
import { useJoinOpenPlay } from "@/hooks/open-play/use-open-play-mutations"
import { authClient } from "@/lib/auth/auth-client"
import { listingState } from "@/lib/open-play/list-order"

type OpenPlayListProps = {
  query: ListOpenPlayQuery
  /** Makes venue names filter buttons; leave out for plain names. */
  onVenueClick?: (venueId: string, venueName: string) => void
  onPageChange?: (page: number) => void
  viewAllHref?: string
  /** Group by day under sticky headers; the Open Play page sets it when no date filter is set. */
  groupByDay?: boolean
  /** One clock for the page's Today/Tomorrow labels. Defaults to mount time. */
  now?: Date
  /** A full game's action links to its venue; off on that venue's own page. */
  linkFullGames?: boolean
}

function OpenPlayList({
  query,
  onVenueClick,
  onPageChange,
  viewAllHref,
  groupByDay = false,
  now: nowProp,
  linkFullGames = true,
}: OpenPlayListProps) {
  const { data, isPending, isError, refetch } = useOpenPlayListings(query)
  const { data: session } = authClient.useSession()
  const join = useJoinOpenPlay()
  const [mountedAt] = useState(() => new Date())
  const now = nowProp ?? mountedAt

  function actionFor(listing: OpenPlayListing) {
    if (listingState(listing) === "full") {
      // On the venue's own page a link back to it is pointless: show the state only.
      return linkFullGames ? (
        <Button asChild className={TICKET_ACTION_CLASS} variant="outline">
          <Link href={`/venues/${listing.venue.slug}`}>View venue</Link>
        </Button>
      ) : (
        <Button className={TICKET_ACTION_CLASS} disabled variant="outline">
          Full
        </Button>
      )
    }
    if (!session) {
      return (
        <Button asChild className={TICKET_ACTION_CLASS}>
          <Link href="/sign-in">Sign in to join</Link>
        </Button>
      )
    }
    return (
      <Button
        className={TICKET_ACTION_CLASS}
        isLoading={join.isPending && join.variables === listing.id}
        onClick={() => join.mutate(listing.id)}
      >
        Join
      </Button>
    )
  }

  if (isPending) {
    return (
      <OpenPlayGridSkeleton
        count={Math.min(query.pageSize ?? 4, 4)}
        withDayHeader={groupByDay}
      />
    )
  }

  if (isError) {
    return (
      <Alert variant="destructive">
        <AlertTitle>Couldn&apos;t load open play games</AlertTitle>
        <AlertDescription>
          <Button variant="outline" size="sm" onClick={() => refetch()}>
            Try again
          </Button>
        </AlertDescription>
      </Alert>
    )
  }

  if (data.items.length === 0) {
    const overshotPage = data.total > 0
    return (
      <Empty>
        <EmptyHeader>
          <EmptyTitle>No open games match</EmptyTitle>
          <EmptyDescription>
            {overshotPage
              ? "That page doesn't exist anymore."
              : "Try another date or clear the venue filter."}
          </EmptyDescription>
        </EmptyHeader>
        {overshotPage && onPageChange ? (
          <EmptyContent>
            <Button variant="outline" size="sm" onClick={() => onPageChange(1)}>
              Go to page 1
            </Button>
          </EmptyContent>
        ) : null}
      </Empty>
    )
  }

  const lastPage = Math.max(Math.ceil(data.total / data.pageSize), 1)

  return (
    <div className="space-y-5">
      <OpenPlayGames
        actionFor={actionFor}
        games={data.items}
        groupByDay={groupByDay}
        now={now}
        onVenueClick={onVenueClick}
      />
      {viewAllHref ? (
        <Button asChild variant="outline">
          <Link href={viewAllHref}>Show all Open Plays</Link>
        </Button>
      ) : onPageChange ? (
        <div className="flex items-center justify-between pt-2">
          <span className="text-sm text-muted-foreground">
            Page {data.page} of {lastPage}
          </span>
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={data.page <= 1}
              onClick={() => onPageChange(data.page - 1)}
            >
              Previous
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={data.page >= lastPage}
              onClick={() => onPageChange(data.page + 1)}
            >
              Next
            </Button>
          </div>
        </div>
      ) : null}
    </div>
  )
}

export { OpenPlayList }
