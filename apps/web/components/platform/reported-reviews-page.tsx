"use client"

import { useState } from "react"
import Link from "next/link"

import { Button } from "@workspace/ui/components/button"
import { Skeleton } from "@workspace/ui/components/skeleton"

import {
  BTN_OUTLINE,
  BTN_SM,
} from "@/components/venue-admin/overview/button-styles"
import { PageHeader, SectionCard } from "@/components/venue-admin/ui"
import {
  useModerateReview,
  useReportedReviews,
} from "@/hooks/platform/use-reported-reviews"
import { REVIEW_REPORT_LABELS } from "@/lib/booking/review-tags"

function ReportedReviewsPage({
  userId,
}: {
  userId: string
}): React.JSX.Element {
  const reported = useReportedReviews(userId)
  const moderate = useModerateReview()
  const [confirming, setConfirming] = useState<string | null>(null)
  // A failed refetch keeps the old rows; never show them once access may be gone.
  const rows = reported.isError ? null : reported.data?.reviews

  return (
    <>
      <PageHeader
        description="Remove a review only if it is fake, abusive, shares personal information, or comes from a competitor or the venue’s own people. A bad rating alone is not a reason."
        eyebrow="Platform"
        title="Reported reviews"
      />

      {reported.isError ? (
        <SectionCard
          className="flex flex-wrap items-center justify-between gap-3 px-5 py-4"
          role="alert"
        >
          <span>Couldn’t load the reports.</span>
          <Button
            className={BTN_OUTLINE}
            onClick={() => void reported.refetch()}
            variant="outline"
          >
            Try again
          </Button>
        </SectionCard>
      ) : null}

      {rows ? (
        rows.length ? (
          <ul className="grid gap-3">
            {rows.map((review) => (
              <li key={review.id}>
                <SectionCard className="grid gap-2 px-5 py-4">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <Link
                      className="font-semibold hover:underline"
                      href={`/venues/${review.venueSlug}/reviews`}
                    >
                      {review.venueName}
                    </Link>
                    <span className="text-[12.5px] text-muted-foreground">
                      {review.author} · {review.rating} of 5 stars
                    </span>
                  </div>
                  <p className="break-words whitespace-pre-line">
                    {review.comment ?? "No comment, rating only."}
                  </p>
                  <p className="text-[12.5px] text-muted-foreground">
                    Reported:{" "}
                    {review.reasons
                      .map(
                        ({ reason, count }) =>
                          `${REVIEW_REPORT_LABELS[reason]} (${count})`
                      )
                      .join(", ")}
                  </p>
                  <div className="flex gap-1.5">
                    <Button
                      className={BTN_SM}
                      disabled={moderate.isPending}
                      onClick={() =>
                        moderate.mutate({ id: review.id, remove: false })
                      }
                      variant="outline"
                    >
                      Keep
                    </Button>
                    <Button
                      className={BTN_SM}
                      disabled={moderate.isPending}
                      onClick={() =>
                        confirming === review.id
                          ? moderate.mutate({ id: review.id, remove: true })
                          : setConfirming(review.id)
                      }
                      variant={
                        confirming === review.id ? "destructive" : "outline"
                      }
                    >
                      {confirming === review.id ? "Confirm removal" : "Remove"}
                    </Button>
                  </div>
                </SectionCard>
              </li>
            ))}
          </ul>
        ) : (
          <SectionCard className="px-5 py-10 text-center text-muted-foreground">
            Nothing reported.
          </SectionCard>
        )
      ) : reported.isError ? null : (
        <SectionCard aria-label="Loading reports" className="grid gap-3 p-5">
          <Skeleton className="h-9" />
          <Skeleton className="h-9" />
        </SectionCard>
      )}
    </>
  )
}

export { ReportedReviewsPage }
