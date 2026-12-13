"use client"

import { useState } from "react"
import Link from "next/link"
import { AnimatePresence, MotionConfig, motion } from "framer-motion"
import { ArrowLeftIcon } from "lucide-react"
import type {
  PublicVenueResponse,
  VenueReviewsResponse,
} from "@workspace/shared"
import { Button } from "@workspace/ui/components/button"
import { Skeleton } from "@workspace/ui/components/skeleton"
import { SiteFooter } from "@/components/site/shell/site-footer"
import { SiteHeader } from "@/components/site/shell/site-header"
import {
  useMyVenueReview,
  useVenueReviews,
} from "@/hooks/public/use-venue-reviews"
import { authClient } from "@/lib/auth/auth-client"
import { verifyEmailHref } from "@/lib/auth/email-verification"
import { REVIEW_TAG_LABELS } from "@/lib/booking/review-tags"
import { ReviewCard } from "./review-card"
import { ReviewForm } from "./review-form"
import { Stars } from "./stars"

const EASE = [0.22, 1, 0.36, 1] as const
const CTA = "h-12 w-full rounded-full font-semibold"

function Summary({ data }: { data: VenueReviewsResponse }) {
  const { average, count, stars, tags } = data
  if (average === null) return null
  return (
    <>
      <div className="flex items-center gap-4">
        <p className="font-heading text-6xl leading-none font-bold tracking-[-0.03em] tabular-nums">
          {average.toFixed(1)}
        </p>
        <div>
          <Stars className="text-[22px]" value={average} />
          <p className="text-sm text-muted-foreground">
            {count} {count === 1 ? "review" : "reviews"}
          </p>
        </div>
      </div>
      <ul aria-label="Ratings by stars" className="grid gap-2">
        {[5, 4, 3, 2, 1].map((n) => (
          <li
            className="grid grid-cols-[2rem_1fr_2rem] items-center gap-3 text-sm text-muted-foreground tabular-nums"
            key={n}
          >
            <span>{n}★</span>
            <span className="h-2 overflow-hidden rounded-full bg-muted">
              <motion.span
                animate={{ scaleX: stars[n - 1]! / count }}
                className="block h-full origin-left bg-foreground"
                initial={{ scaleX: 0 }}
                transition={{ duration: 0.8, ease: EASE }}
              />
            </span>
            <span className="text-right">{stars[n - 1]}</span>
          </li>
        ))}
      </ul>
      {tags.length ? (
        <div className="grid gap-2">
          <h2 className="text-sm font-semibold">Players mention</h2>
          <ul className="flex flex-wrap gap-2">
            {tags.map(({ tag, count: mentions }) => (
              <li
                className="rounded-full bg-blue-soft px-3 py-1.5 text-sm text-blue-soft-foreground"
                key={tag}
              >
                {REVIEW_TAG_LABELS[tag]} · {mentions}
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </>
  )
}

function VenueReviewsPage({ venue }: { venue: PublicVenueResponse }) {
  const query = useVenueReviews(venue.slug)
  const session = authClient.useSession()
  const userId = session.data?.user.id
  const mine = useMyVenueReview(venue.slug, userId)
  const [writing, setWriting] = useState(false)
  const [posted, setPosted] = useState(false)
  const venueHref = `/venues/${encodeURIComponent(venue.slug)}`
  const returnTo = `${venueHref}/reviews`
  const blocked = mine.data?.blocked

  const action = session.isPending ? null : !userId ? (
    <Button asChild className={CTA}>
      <Link href={`/sign-in?returnTo=${encodeURIComponent(returnTo)}`}>
        Sign in to review
      </Link>
    </Button>
  ) : blocked === "UNVERIFIED" ? (
    <Button asChild className={CTA}>
      <Link href={verifyEmailHref(returnTo)}>Verify your email to review</Link>
    </Button>
  ) : blocked ? (
    <p className="text-sm text-muted-foreground">
      {blocked === "TEAM"
        ? "Team members can’t review their own venue."
        : "Your review of this venue was removed."}
    </p>
  ) : mine.data && !writing ? (
    <Button
      className={CTA}
      onClick={() => {
        setWriting(true)
        setPosted(false)
      }}
      type="button"
    >
      {mine.data.review ? "Edit your review" : "Write a review"}
    </Button>
  ) : null

  return (
    <MotionConfig reducedMotion="user">
      <div className="flex min-h-svh flex-col bg-background font-sans text-foreground">
        <SiteHeader />
        <main className="mx-auto w-full max-w-[1072px] flex-1 px-4 pt-5 pb-20 md:px-8 md:pt-8">
          <Link
            className="inline-flex min-h-11 items-center gap-2 rounded-md text-sm font-semibold text-muted-foreground outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
            href={venueHref}
          >
            <ArrowLeftIcon aria-hidden="true" className="size-4" />
            {venue.name}
          </Link>
          <h1 className="mt-2 mb-8 font-heading text-3xl font-semibold tracking-normal text-balance md:mb-10 md:text-4xl">
            Reviews
          </h1>

          {query.isPending ? (
            <div className="grid gap-4" role="status">
              <span className="sr-only">Loading reviews…</span>
              <Skeleton className="h-24 w-64" />
              <Skeleton className="h-32 w-full" />
            </div>
          ) : query.isError ? (
            <div className="flex flex-col items-start gap-3" role="alert">
              <p>We couldn’t load the reviews.</p>
              <Button onClick={() => void query.refetch()} variant="outline">
                Try again
              </Button>
            </div>
          ) : (
            <div className="grid items-start gap-10 lg:grid-cols-[320px_minmax(0,1fr)] lg:gap-14">
              <motion.aside
                animate={{ opacity: 1, y: 0 }}
                className="flex flex-col gap-6 lg:sticky lg:top-6"
                initial={{ opacity: 0, y: 14 }}
                transition={{ duration: 0.5, ease: EASE }}
              >
                <Summary data={query.data} />
                {action}
              </motion.aside>

              <div className="flex min-w-0 flex-col gap-4">
                {posted ? (
                  <p
                    className="rounded-2xl bg-success-soft p-4 font-semibold text-success-soft-foreground"
                    role="status"
                  >
                    Thanks, your review is up.
                  </p>
                ) : null}
                <AnimatePresence initial={false}>
                  {writing && mine.data ? (
                    <motion.div
                      animate={{ opacity: 1, height: "auto" }}
                      className="overflow-hidden"
                      exit={{ opacity: 0, height: 0 }}
                      initial={{ opacity: 0, height: 0 }}
                      transition={{ duration: 0.35, ease: EASE }}
                    >
                      <div className="mb-2 flex items-center justify-between gap-3">
                        <p className="text-sm text-muted-foreground">
                          Only review a place you’ve actually played at.
                        </p>
                        <Button
                          className="min-h-11 rounded-full"
                          onClick={() => setWriting(false)}
                          type="button"
                          variant="ghost"
                        >
                          Cancel
                        </Button>
                      </div>
                      <ReviewForm
                        onDone={() => {
                          setWriting(false)
                          setPosted(true)
                        }}
                        review={mine.data.review}
                        slug={venue.slug}
                      />
                    </motion.div>
                  ) : null}
                </AnimatePresence>
                {query.data.reviews.length ? (
                  <ul className="flex flex-col gap-3">
                    {query.data.reviews.map((review, index) => (
                      <ReviewCard
                        canRemove={Boolean(mine.data?.canRemove)}
                        canReply={Boolean(mine.data?.canReply)}
                        canReport={Boolean(mine.data?.canReport)}
                        index={index}
                        key={review.id}
                        review={review}
                        slug={venue.slug}
                        venueName={venue.name}
                      />
                    ))}
                  </ul>
                ) : writing ? null : (
                  <div className="flex flex-col items-center gap-3 rounded-[28px] border border-dashed border-border px-6 py-16 text-center">
                    <Stars className="text-[28px]" value={0} />
                    <h2 className="font-heading text-xl font-semibold">
                      No reviews yet
                    </h2>
                    <p className="max-w-[40ch] text-muted-foreground">
                      Played at {venue.name}? Yours can be the first one players
                      see.
                    </p>
                  </div>
                )}
              </div>
            </div>
          )}
        </main>
        <SiteFooter />
      </div>
    </MotionConfig>
  )
}

export { VenueReviewsPage }
