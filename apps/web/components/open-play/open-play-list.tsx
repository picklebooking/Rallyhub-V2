"use client"

import Link from "next/link"
import type { ListOpenPlayQuery } from "@workspace/shared"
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

import { OpenPlayCard } from "@/components/open-play/open-play-card"
import { OpenPlayGridSkeleton } from "@/components/open-play/open-play-card-skeleton"
import { useOpenPlayListings } from "@/hooks/open-play/use-open-play-listings"
import { useJoinOpenPlay } from "@/hooks/open-play/use-open-play-mutations"
import { authClient } from "@/lib/auth/auth-client"

type OpenPlayListProps = {
  query: ListOpenPlayQuery
  onVenueClick: (venueId: string, venueName: string) => void
  onPageChange?: (page: number) => void
  viewAllHref?: string
}

function OpenPlayList({
  query,
  onVenueClick,
  onPageChange,
  viewAllHref,
}: OpenPlayListProps) {
  const { data, isPending, isError, refetch } = useOpenPlayListings(query)
  const { data: session } = authClient.useSession()
  const join = useJoinOpenPlay()

  if (isPending) {
    return <OpenPlayGridSkeleton count={Math.min(query.pageSize ?? 4, 4)} />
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
      <div className="grid [grid-template-columns:repeat(auto-fill,minmax(300px,1fr))] gap-5">
        {data.items.map((listing) => (
          <OpenPlayCard
            key={listing.id}
            listing={listing}
            onVenueClick={onVenueClick}
            action={
              listing.isFull ? (
                <Button disabled>Full</Button>
              ) : session ? (
                <Button
                  isLoading={join.isPending && join.variables === listing.id}
                  onClick={() => join.mutate(listing.id)}
                >
                  Join
                </Button>
              ) : (
                <Button asChild variant="outline">
                  <Link href="/sign-in">Sign in to join</Link>
                </Button>
              )
            }
          />
        ))}
      </div>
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
