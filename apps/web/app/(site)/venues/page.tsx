import { Suspense } from "react"

import { MarketplacePage } from "@/components/site/venues/marketplace-page"

export default function Page() {
  return (
    <Suspense>
      <MarketplacePage />
    </Suspense>
  )
}
