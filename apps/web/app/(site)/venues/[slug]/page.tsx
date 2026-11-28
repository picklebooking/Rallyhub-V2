import { VenuePage } from "@/components/site/venue/venue-page"
import { loadPublicVenue } from "@/lib/api/public-venues.server"
export const dynamic = "force-dynamic"
export default async function Page({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  const venue = await loadPublicVenue(slug)
  return (
    <VenuePage initialVenue={venue} nowMs={new Date().getTime()} slug={slug} />
  )
}
