export type ReviewTag =
  | "GOOD_LIGHTING"
  | "FRIENDLY_STAFF"
  | "GREAT_SURFACE"
  | "EASY_PARKING"
  | "CLEAN_RESTROOMS"
  | "GETS_CROWDED"

export type VenueReview = {
  id: string
  /** First name and last initial only. */
  author: string
  rating: number
  tags: ReviewTag[]
  comment: string | null
  createdAt: string
  reply: string | null
  /** The author has a finished booking here on RallyHub. */
  booked: boolean
}

export type VenueReviewsResponse = {
  /** null while there are no reviews. */
  average: number | null
  count: number
  /** Number of 1, 2, 3, 4 and 5 star reviews, in that order. */
  stars: number[]
  /** Most mentioned first. */
  tags: { tag: ReviewTag; count: number }[]
  reviews: VenueReview[]
}

export type MyVenueReviewResponse = {
  /** null when the caller may post; otherwise why not. */
  blocked: "UNVERIFIED" | "TEAM" | "REMOVED" | null
  /** A verified account may report a review. */
  canReport: boolean
  review: { rating: number; tags: ReviewTag[]; comment: string | null } | null
  canReply: boolean
  canRemove: boolean
}

export type SaveVenueReviewRequest = {
  rating: number
  tags: ReviewTag[]
  comment?: string
}

export type ReplyVenueReviewRequest = { reply: string }

export type ReviewPromptsResponse = {
  venues: { slug: string; name: string; playedAt: string }[]
}

export type ReviewReportReason =
  | "FAKE"
  | "ABUSIVE"
  | "PERSONAL_INFO"
  | "CONFLICT"

export type ReportVenueReviewRequest = { reason: ReviewReportReason }

export type ReportedReview = {
  id: string
  venueName: string
  venueSlug: string
  author: string
  rating: number
  comment: string | null
  reasons: { reason: ReviewReportReason; count: number }[]
  lastReportedAt: string
}

export type ReportedReviewsResponse = { reviews: ReportedReview[] }
