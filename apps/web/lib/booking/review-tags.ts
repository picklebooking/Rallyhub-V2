import type { ReviewReportReason, ReviewTag } from "@workspace/shared"

export const REVIEW_TAG_LABELS: Record<ReviewTag, string> = {
  GOOD_LIGHTING: "Good lighting",
  FRIENDLY_STAFF: "Friendly staff",
  GREAT_SURFACE: "Great surface",
  EASY_PARKING: "Easy parking",
  CLEAN_RESTROOMS: "Clean restrooms",
  GETS_CROWDED: "Gets crowded",
}

export const REVIEW_REPORT_LABELS: Record<ReviewReportReason, string> = {
  FAKE: "Fake or never played",
  ABUSIVE: "Abusive",
  PERSONAL_INFO: "Personal information",
  CONFLICT: "Competitor or staff",
}
