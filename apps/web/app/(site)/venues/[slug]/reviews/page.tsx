import type { Metadata } from "next"
import { VenueReviewsPage } from "@/components/site/venue/reviews/venue-reviews-page"
import { loadPublicVenue } from "@/lib/api/public-venues.server"
import { pageMetadata } from "@/lib/site/seo"

export const dynamic = "force-dynamic"

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>
}): Promise<Metadata> {
  const { slug } = await params
  const venue = await loadPublicVenue(slug)
  return pageMetadata({
    title: `Reviews of ${venue.name}`,
    description: `What players say about playing pickleball at ${venue.name}.`,
    path: `/venues/${encodeURIComponent(venue.slug)}/reviews`,
    image: venue.shareImage,
  })
}

export default async function Page({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  return <VenueReviewsPage venue={await loadPublicVenue(slug)} />
}
