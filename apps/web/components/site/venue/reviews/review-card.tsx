"use client"

import { useState } from "react"
import { motion } from "framer-motion"
import { CircleCheckIcon, StarIcon } from "lucide-react"
import type { ReviewReportReason, VenueReview } from "@workspace/shared"
import { Button } from "@workspace/ui/components/button"
import { Textarea } from "@workspace/ui/components/textarea"
import { useReviewMutations } from "@/hooks/public/use-venue-reviews"
import {
  REVIEW_REPORT_LABELS,
  REVIEW_TAG_LABELS,
} from "@/lib/booking/review-tags"

function ReviewCard({
  slug,
  venueName,
  review,
  index,
  canReply,
  canRemove,
  canReport,
}: {
  slug: string
  venueName: string
  review: VenueReview
  index: number
  canReply: boolean
  canRemove: boolean
  canReport: boolean
}) {
  const { reply, report, remove } = useReviewMutations(slug)
  const [draft, setDraft] = useState<string | null>(null)
  const [confirming, setConfirming] = useState(false)
  const [reporting, setReporting] = useState(false)

  return (
    <motion.li
      animate={{ opacity: 1, y: 0 }}
      className="flex flex-col gap-2.5 rounded-2xl border border-border p-4"
      initial={{ opacity: 0, y: 12 }}
      transition={{ delay: Math.min(index, 5) * 0.07 }}
    >
      <div className="flex items-center gap-3">
        <span
          aria-hidden="true"
          className="grid size-10 shrink-0 place-items-center rounded-full bg-blue-soft font-semibold text-blue-soft-foreground"
        >
          {review.author.charAt(0).toUpperCase()}
        </span>
        <div className="min-w-0">
          <p className="truncate font-semibold">{review.author}</p>
          <p className="text-xs text-muted-foreground">
            {new Date(review.createdAt).toLocaleDateString("en-PH", {
              month: "short",
              day: "numeric",
              year: "numeric",
            })}
          </p>
          {review.booked ? (
            <p className="mt-1 inline-flex items-center gap-1 rounded-full bg-success-soft px-2 py-0.5 text-xs font-medium text-success-soft-foreground">
              <CircleCheckIcon aria-hidden="true" className="size-3" />
              Booked on RallyHub
            </p>
          ) : null}
        </div>
        <p
          aria-label={`${review.rating} out of 5`}
          className="ml-auto flex items-center gap-1 font-semibold"
        >
          <StarIcon
            aria-hidden="true"
            className="size-4 fill-ball text-ball-deep"
          />
          {review.rating}
        </p>
      </div>
      {review.comment ? (
        <p className="break-words whitespace-pre-line">{review.comment}</p>
      ) : null}
      {review.tags.length ? (
        <ul className="flex flex-wrap gap-1.5">
          {review.tags.map((tag) => (
            <li className="rounded-full bg-muted px-2.5 py-1 text-xs" key={tag}>
              {REVIEW_TAG_LABELS[tag]}
            </li>
          ))}
        </ul>
      ) : null}
      {review.reply && draft === null ? (
        <div className="rounded-xl bg-muted p-3 text-sm">
          <p className="font-semibold">{venueName} replied</p>
          <p className="break-words whitespace-pre-line">{review.reply}</p>
        </div>
      ) : null}

      {draft !== null ? (
        <form
          className="flex flex-col gap-2"
          onSubmit={(event) => {
            event.preventDefault()
            reply.mutate(
              { reviewId: review.id, reply: draft },
              { onSuccess: () => setDraft(null) }
            )
          }}
        >
          <Textarea
            aria-label={`Reply to ${review.author}`}
            className="min-h-20 text-base"
            maxLength={1000}
            onChange={(event) => setDraft(event.target.value)}
            value={draft}
          />
          <div className="flex gap-2">
            <Button
              className="min-h-11 rounded-full px-5"
              disabled={reply.isPending}
              type="submit"
            >
              {draft.trim() ? "Post reply" : "Remove reply"}
            </Button>
            <Button
              className="min-h-11 rounded-full"
              onClick={() => setDraft(null)}
              type="button"
              variant="ghost"
            >
              Cancel
            </Button>
          </div>
        </form>
      ) : null}

      {(canReply && draft === null) || canRemove ? (
        <div className="flex flex-wrap gap-2">
          {canReply && draft === null ? (
            <Button
              className="min-h-11 rounded-full"
              onClick={() => setDraft(review.reply ?? "")}
              type="button"
              variant="outline"
            >
              {review.reply ? "Edit reply" : "Reply"}
            </Button>
          ) : null}
          {canRemove ? (
            <Button
              className="min-h-11 rounded-full"
              disabled={remove.isPending}
              onClick={() =>
                confirming ? remove.mutate(review.id) : setConfirming(true)
              }
              type="button"
              variant={confirming ? "destructive" : "ghost"}
            >
              {confirming ? "Remove for good" : "Remove"}
            </Button>
          ) : null}
        </div>
      ) : null}
      {!canReport ? null : report.isSuccess ? (
        <p className="text-sm text-muted-foreground" role="status">
          Reported. We’ll take a look.
        </p>
      ) : reporting ? (
        <div
          aria-label="Why are you reporting this review?"
          className="flex flex-wrap gap-2"
          role="group"
        >
          {(Object.keys(REVIEW_REPORT_LABELS) as ReviewReportReason[]).map(
            (reason) => (
              <Button
                className="min-h-11 rounded-full"
                disabled={report.isPending}
                key={reason}
                onClick={() => report.mutate({ reviewId: review.id, reason })}
                type="button"
                variant="outline"
              >
                {REVIEW_REPORT_LABELS[reason]}
              </Button>
            )
          )}
          <Button
            className="min-h-11 rounded-full"
            onClick={() => setReporting(false)}
            type="button"
            variant="ghost"
          >
            Cancel
          </Button>
        </div>
      ) : (
        <button
          className="min-h-11 w-fit rounded-sm text-sm text-muted-foreground underline underline-offset-4 outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
          onClick={() => setReporting(true)}
          type="button"
        >
          Report
        </button>
      )}
      {reply.isError || report.isError || remove.isError ? (
        <p className="text-sm text-destructive" role="alert">
          That didn’t work. Try again.
        </p>
      ) : null}
    </motion.li>
  )
}

export { ReviewCard }
