import type { Metadata } from "next"
import { venueMetadata } from "@/lib/site/seo"
import { VenuePage } from "@/components/site/venue/venue-page"
import { loadPublicVenue } from "@/lib/api/public-venues.server"
import { parseDayParam } from "@/lib/booking/day-link"
export const dynamic = "force-dynamic"
export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>
}): Promise<Metadata> {
  const { slug } = await params
  return venueMetadata(await loadPublicVenue(slug))
}

export default async function Page({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>
  searchParams: Promise<{
    date?: string | string[]
    resume?: string | string[]
  }>
}) {
  const { slug } = await params
  const { date, resume } = await searchParams
  const venue = await loadPublicVenue(slug)
  return (
    <VenuePage
      initialVenue={venue}
      nowMs={new Date().getTime()}
      slug={slug}
      initialDate={parseDayParam(date)}
      resume={resume === "1"}
    />
  )
}
