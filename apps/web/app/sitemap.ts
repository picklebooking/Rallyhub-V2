import type { MetadataRoute } from "next"
import type { ListPublicVenuesResponse } from "@workspace/shared"
import { serverApiClient } from "@/lib/server-api"
import { siteUrl, sitemapEntries } from "@/lib/site/seo"

// The API service binding exists at runtime; never freeze an outage at build time.
export const dynamic = "force-dynamic"

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = siteUrl(process.env)
  try {
    const { data } = await serverApiClient.get<ListPublicVenuesResponse>(
      "/v1/public/venues",
      { timeout: 5_000 }
    )
    return sitemapEntries(
      base,
      data.venues.map((venue) => venue.slug)
    )
  } catch {
    return sitemapEntries(base, [])
  }
}
