import { VenuePage } from "@/components/site/venue/venue-page"
import { loadPublicVenue } from "@/lib/api/public-venues.server"
export const dynamic = "force-dynamic"
export default async function Page({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>
  searchParams: Promise<{ date?: string; resume?: string }>
}) {
  const { slug } = await params
  const { date, resume } = await searchParams
  const venue = await loadPublicVenue(slug)
  return (
    <VenuePage
      initialVenue={venue}
      nowMs={new Date().getTime()}
      slug={slug}
      initialDate={date}
      resume={resume === "1"}
    />
  )
}
