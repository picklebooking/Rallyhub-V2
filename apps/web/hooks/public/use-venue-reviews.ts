import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import type {
  ReviewReportReason,
  SaveVenueReviewRequest,
} from "@workspace/shared"
import {
  getMyVenueReview,
  getReviewPrompts,
  getVenueReviews,
  removeReview,
  replyToReview,
  reportReview,
  saveVenueReview,
} from "@/lib/api/reviews"

export function useVenueReviews(slug: string) {
  return useQuery({
    queryKey: ["venue-reviews", slug],
    queryFn: () => getVenueReviews(slug),
  })
}

/** What the signed-in user may do here; off while signed out. */
export function useMyVenueReview(slug: string, userId: string | undefined) {
  return useQuery({
    queryKey: ["my-venue-review", slug, userId],
    queryFn: () => getMyVenueReview(slug),
    enabled: Boolean(userId),
    retry: false,
  })
}

export function useReviewPrompts() {
  return useQuery({
    queryKey: ["review-prompts"],
    queryFn: getReviewPrompts,
    retry: false,
  })
}

export function useReviewMutations(slug: string) {
  const client = useQueryClient()
  const onSuccess = () =>
    Promise.all(
      ["venue-reviews", "my-venue-review", "review-prompts"].map((key) =>
        client.invalidateQueries({ queryKey: [key] })
      )
    )
  return {
    save: useMutation({
      mutationFn: (body: SaveVenueReviewRequest) => saveVenueReview(slug, body),
      onSuccess,
    }),
    reply: useMutation({
      mutationFn: (v: { reviewId: string; reply: string }) =>
        replyToReview(slug, v.reviewId, v.reply),
      onSuccess,
    }),
    report: useMutation({
      mutationFn: (v: { reviewId: string; reason: ReviewReportReason }) =>
        reportReview(slug, v.reviewId, v.reason),
    }),
    remove: useMutation({
      mutationFn: (reviewId: string) => removeReview(slug, reviewId),
      onSuccess,
    }),
  }
}
