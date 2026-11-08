import { notFound } from "next/navigation"

import { VenuePage } from "@/components/site/venue/venue-page"
import { SAMPLE_VENUES } from "@/lib/venues/sample-venues"

// "Today" and the current hour are computed per request.
export const dynamic = "force-dynamic"

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  if (!SAMPLE_VENUES.some((v) => v.id === slug)) notFound()
  return <VenuePage nowMs={new Date().getTime()} slug={slug} />
}
