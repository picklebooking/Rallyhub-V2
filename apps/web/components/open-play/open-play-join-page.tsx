"use client"

import Link from "next/link"
import { useParams } from "next/navigation"
import { useState } from "react"
import {
  Alert,
  AlertDescription,
  AlertTitle,
} from "@workspace/ui/components/alert"
import { Button } from "@workspace/ui/components/button"

import { SiteFooter } from "@/components/site/shell/site-footer"
import { SiteHeader } from "@/components/site/shell/site-header"
import { OpenPlayCardSkeleton } from "@/components/open-play/open-play-card-skeleton"
import { OpenPlayBookerControls } from "@/components/open-play/open-play-booker-controls"
import {
  OpenPlayCard,
  TICKET_ACTION_CLASS,
} from "@/components/open-play/open-play-card"
import { useOpenPlayByToken } from "@/hooks/open-play/use-open-play-by-token"
import {
  useJoinOpenPlayByToken,
  useLeaveOpenPlay,
} from "@/hooks/open-play/use-open-play-mutations"
import { getDayLabel } from "@/lib/open-play/ticket-state"

function OpenPlayJoinPage() {
  const { token } = useParams<{ token: string }>()
  const { data, isPending, isError } = useOpenPlayByToken(token)
  const join = useJoinOpenPlayByToken()
  const leave = useLeaveOpenPlay()
  const [now] = useState(() => new Date())

  return (
    <>
      <SiteHeader />
      <main className="bg-background text-foreground">
        <div className="mx-auto max-w-3xl space-y-6 px-6 py-10">
          <div className="space-y-2">
            <p className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
              Open play invite
            </p>
            <h1 className="font-heading text-3xl font-semibold tracking-normal md:text-4xl">
              You&apos;re invited to play
            </h1>
          </div>

          {isPending ? (
            <div aria-busy="true" aria-label="Loading game" role="status">
              <OpenPlayCardSkeleton />
            </div>
          ) : isError ? (
            <Alert>
              <AlertTitle>This game isn&apos;t available</AlertTitle>
              <AlertDescription>
                The link may be wrong, or the booking was cancelled.{" "}
                <Link href="/open-play" className="underline">
                  Browse other open games
                </Link>
                .
              </AlertDescription>
            </Alert>
          ) : (
            <>
              <OpenPlayCard
                headingLevel={2}
                listing={data.listing}
                day={getDayLabel(
                  data.listing.startsAt,
                  data.listing.venue.timezone,
                  now
                )}
                action={
                  data.viewer?.isBooker ? null : data.listing.isFull &&
                    !data.viewer?.hasSeat ? (
                    // Full games show "View venue" to everyone, signed in or
                    // not, as on the Open Play list.
                    <Button
                      asChild
                      className={TICKET_ACTION_CLASS}
                      variant="outline"
                    >
                      <Link href={`/venues/${data.listing.venue.slug}`}>
                        View venue
                      </Link>
                    </Button>
                  ) : data.viewer === null ? (
                    <Button asChild className={TICKET_ACTION_CLASS}>
                      <Link href="/sign-in">Sign in to join</Link>
                    </Button>
                  ) : data.viewer.hasSeat ? (
                    <Button
                      className={TICKET_ACTION_CLASS}
                      variant="outline"
                      isLoading={leave.isPending}
                      onClick={() => leave.mutate(data.listing.id)}
                    >
                      Leave
                    </Button>
                  ) : (
                    <Button
                      className={TICKET_ACTION_CLASS}
                      isLoading={join.isPending}
                      onClick={() => join.mutate(token)}
                    >
                      Join
                    </Button>
                  )
                }
              />
              {data.viewer?.isBooker ? (
                <OpenPlayBookerControls
                  bookingId={data.listing.id}
                  isPublic={data.isPublic}
                />
              ) : null}
            </>
          )}
        </div>
      </main>
      <SiteFooter />
    </>
  )
}

export { OpenPlayJoinPage }
