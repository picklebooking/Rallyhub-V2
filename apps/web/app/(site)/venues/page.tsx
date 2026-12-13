import { Suspense } from "react"

import { MarketplacePage } from "@/components/site/venues/marketplace-page"

import { pageMetadata } from "@/lib/site/seo"

export const metadata = pageMetadata({
  title: "Pickleball venues",
  description:
    "Explore pickleball venues, compare hourly rates and find your next court.",
  path: "/venues",
})

export default function Page() {
  return (
    <Suspense>
      <MarketplacePage />
    </Suspense>
  )
}
