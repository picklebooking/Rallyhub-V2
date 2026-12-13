import assert from "node:assert/strict"
import test from "node:test"
import type { PublicVenueResponse } from "@workspace/shared"
import {
  pageMetadata,
  siteUrl,
  sitemapEntries,
  robotsRules,
  venueMetadata,
} from "./seo.ts"

const venue: PublicVenueResponse = {
  id: "venue-1",
  slug: "club",
  name: "Club",
  city: "Cebu",
  address: null,
  coverImage: "https://private.test/cover?token=secret",
  shareImage: null,
  logo: null,
  description: null,
  courtSetting: null,
  amenities: [],
  latitude: null,
  longitude: null,
  facebookUrl: null,
  instagramUrl: null,
  phone: null,
  email: null,
  timezone: "Asia/Manila",
  hourlyRate: null,
  eveningRate: null,
  eveningStartsAtMinute: 1020,
  bookingReady: true,
  courtCount: 1,
  minDurationHours: 1,
  maxDurationHours: 4,
  horizonDays: 14,
  courts: [],
}

test("site origin follows explicit, Vercel production and local precedence", () => {
  assert.equal(siteUrl({}), "http://localhost:3000")
  assert.equal(
    siteUrl({ VERCEL_PROJECT_PRODUCTION_URL: "rallyhub-two.vercel.app" }),
    "https://rallyhub-two.vercel.app"
  )
  assert.equal(
    siteUrl({
      NEXT_PUBLIC_SITE_URL: "https://rallyhub.test///",
      VERCEL_PROJECT_PRODUCTION_URL: "other.test",
    }),
    "https://rallyhub.test"
  )
})

test("page metadata supplies complete social defaults and a query-free canonical", () => {
  const metadata = pageMetadata({
    title: "Venues",
    description: "Find a court",
    path: "/venues?date=2026-12-14&resume=1",
  })
  assert.equal(metadata.title, "Venues")
  assert.deepEqual(metadata.alternates, { canonical: "/venues" })
  assert.equal(metadata.openGraph?.title, "Venues | RallyHub")
  assert.deepEqual(metadata.openGraph?.images, ["/brand/share-default.png"])
  assert.deepEqual(metadata.twitter?.images, ["/brand/share-default.png"])
  assert.equal(metadata.twitter?.title, "Venues | RallyHub")
})

test("venue metadata omits missing city and uses a clean fallback description", () => {
  const metadata = venueMetadata({ ...venue, city: null })
  assert.equal(metadata.title, "Club")
  assert.equal(metadata.description, "Book a pickleball court at Club")
  const priced = venueMetadata({ ...venue, hourlyRate: "800.00" })
  assert.equal(priced.title, "Club · Cebu")
  assert.equal(
    priced.description,
    "Book a pickleball court at Club from ₱800.00/hour"
  )
  assert.deepEqual(priced.alternates, { canonical: "/venues/club" })
})

test("venue descriptions collapse whitespace and are limited to 160 characters", () => {
  assert.equal(
    venueMetadata({ ...venue, description: "  Courts\n for\t everyone.  " })
      .description,
    "Courts for everyone."
  )
  const description = venueMetadata({
    ...venue,
    description: "word ".repeat(100),
  }).description
  assert.equal(description?.length, 160)
  assert.equal(
    venueMetadata({ ...venue, description: " \n " }).description,
    "Book a pickleball court at Club"
  )
})

test("venue metadata shares only permanent images, never the signed display cover", () => {
  assert.deepEqual(venueMetadata(venue).openGraph?.images, [
    "/brand/share-default.png",
  ])
  const shared = venueMetadata({
    ...venue,
    shareImage: "https://media.test/club.png",
  })
  assert.deepEqual(shared.openGraph?.images, ["https://media.test/club.png"])
  assert.deepEqual(shared.twitter?.images, ["https://media.test/club.png"])
})

test("sitemap contains public static routes and encoded venue paths only", () => {
  const base = "https://rallyhub.test"
  assert.deepEqual(
    sitemapEntries(base, ["club", "north-side"]).map((entry) => entry.url),
    [
      `${base}/`,
      `${base}/venues`,
      `${base}/open-play`,
      `${base}/for-facilities`,
      `${base}/privacy`,
      `${base}/terms`,
      `${base}/venues/club`,
      `${base}/venues/north-side`,
    ]
  )
  assert.equal(sitemapEntries(base, []).length, 6)
})

test("production robots allows public pages and disallows only workspace prefixes", () => {
  const env = {
    NEXT_PUBLIC_SITE_URL: "https://rallyhub.test",
    VERCEL_ENV: "production",
  }
  const expected = {
    rules: {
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
    sitemap: "https://rallyhub.test/sitemap.xml",
  }
  assert.deepEqual(robotsRules(env), expected)
  assert.deepEqual(
    robotsRules({ NEXT_PUBLIC_SITE_URL: env.NEXT_PUBLIC_SITE_URL }),
    expected
  )
})

test("preview robots disallows everything even with a production NODE_ENV", () => {
  assert.deepEqual(
    robotsRules({ VERCEL_ENV: "preview", NODE_ENV: "production" }).rules,
    { userAgent: "*", disallow: "/" }
  )
  assert.deepEqual(robotsRules({ VERCEL_ENV: "development" }).rules, {
    userAgent: "*",
    disallow: "/",
  })
})

test("metadata without a path claims no address for pages to inherit", () => {
  const metadata = pageMetadata({
    title: "RallyHub",
    description: "Find a court",
  })
  assert.equal(metadata.alternates, undefined)
  assert.equal(Object.hasOwn(metadata.openGraph ?? {}, "url"), false)
  assert.deepEqual(metadata.openGraph?.images, ["/brand/share-default.png"])
})
