import type { Metadata, MetadataRoute } from "next"
import type { PublicVenueResponse } from "@workspace/shared"

export const DEFAULT_DESCRIPTION =
  "Find pickleball courts, book a time and join Open Play games with RallyHub."
const DEFAULT_IMAGE = "/brand/share-default.png"

export function siteUrl(env: Record<string, string | undefined>): string {
  const explicit = env.NEXT_PUBLIC_SITE_URL?.trim()
  const production = env.VERCEL_PROJECT_PRODUCTION_URL?.trim()
  return (
    explicit || (production ? `https://${production}` : "http://localhost:3000")
  ).replace(/\/+$/, "")
}

export function pageMetadata(input: {
  title: string
  description: string
  /** Omit for defaults that pages inherit, so none claims another's address. */
  path?: string
  image?: string | null
}): Metadata {
  const { title, description } = input
  const canonical =
    input.path === undefined ? undefined : input.path.split(/[?#]/, 1)[0] || "/"
  const images = [input.image || DEFAULT_IMAGE]
  const socialTitle = title === "RallyHub" ? title : `${title} | RallyHub`
  return {
    title,
    description,
    ...(canonical && { alternates: { canonical } }),
    openGraph: {
      type: "website",
      siteName: "RallyHub",
      title: socialTitle,
      description,
      ...(canonical && { url: canonical }),
      images,
    },
    twitter: {
      card: "summary_large_image",
      title: socialTitle,
      description,
      images,
    },
  }
}

export function venueMetadata(venue: PublicVenueResponse): Metadata {
  const city = venue.city?.trim()
  const fallback = `Book a pickleball court at ${venue.name}${venue.hourlyRate !== null ? ` from ₱${venue.hourlyRate}/hour` : ""}`
  const description = (venue.description?.trim() || fallback)
    .replace(/\s+/g, " ")
    .slice(0, 160)
  return pageMetadata({
    title: city ? `${venue.name} · ${city}` : venue.name,
    description,
    path: `/venues/${encodeURIComponent(venue.slug)}`,
    image: venue.shareImage,
  })
}

export function sitemapEntries(
  base: string,
  slugs: readonly string[]
): MetadataRoute.Sitemap {
  const paths = [
    "/",
    "/venues",
    "/open-play",
    "/for-facilities",
    "/privacy",
    "/terms",
    ...slugs.map((slug) => `/venues/${encodeURIComponent(slug)}`),
  ]
  return paths.map((path) => ({ url: `${base}${path}` }))
}

export function robotsRules(
  env: Record<string, string | undefined>
): MetadataRoute.Robots {
  const preview =
    env.VERCEL_ENV !== undefined && env.VERCEL_ENV !== "production"
  return {
    rules: preview
      ? { userAgent: "*", disallow: "/" }
      : {
          userAgent: "*",
          allow: "/",
          disallow: [
            "/venue-admin",
            "/dashboard",
            "/settings",
            "/platform",
            "/team-invite",
          ],
        },
    sitemap: `${siteUrl(env)}/sitemap.xml`,
  }
}
