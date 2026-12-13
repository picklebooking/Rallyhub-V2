import type {
  MyVenueReviewResponse,
  ReportedReviewsResponse,
  ReviewReportReason,
  ReviewPromptsResponse,
  SaveVenueReviewRequest,
  VenueReviewsResponse,
} from "@workspace/shared"
import { apiClient } from "@/lib/axios"

const base = (slug: string) => `/v1/reviews/venues/${encodeURIComponent(slug)}`

export async function getVenueReviews(slug: string) {
  return (await apiClient.get<VenueReviewsResponse>(base(slug))).data
}
export async function getMyVenueReview(slug: string) {
  return (await apiClient.get<MyVenueReviewResponse>(`${base(slug)}/mine`)).data
}
export async function saveVenueReview(
  slug: string,
  body: SaveVenueReviewRequest
) {
  await apiClient.put(`${base(slug)}/mine`, body)
}
export async function replyToReview(
  slug: string,
  reviewId: string,
  reply: string
) {
  await apiClient.put(`${base(slug)}/${reviewId}/reply`, { reply })
}
export async function removeReview(slug: string, reviewId: string) {
  await apiClient.delete(`${base(slug)}/${reviewId}`)
}
export async function getReviewPrompts() {
  return (await apiClient.get<ReviewPromptsResponse>("/v1/reviews/prompts"))
    .data
}
export async function reportReview(
  slug: string,
  reviewId: string,
  reason: ReviewReportReason
) {
  await apiClient.post(`${base(slug)}/${reviewId}/report`, { reason })
}
export async function getReportedReviews() {
  return (
    await apiClient.get<ReportedReviewsResponse>("/v1/admin/reviews/reported")
  ).data
}
export async function removeReportedReview(reviewId: string) {
  await apiClient.delete(`/v1/admin/reviews/${reviewId}`)
}
export async function keepReportedReview(reviewId: string) {
  await apiClient.delete(`/v1/admin/reviews/${reviewId}/reports`)
}
