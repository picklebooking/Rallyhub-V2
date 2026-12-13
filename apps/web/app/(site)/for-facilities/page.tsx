import type { Metadata } from "next"

import { FacilitiesPage } from "@/components/site/facilities/facilities-page"
import { pageMetadata } from "@/lib/site/seo"

export const metadata: Metadata = pageMetadata({
  title: "For facilities",
  description:
    "Take court bookings online, review payments and run Open Play from one dashboard.",
  path: "/for-facilities",
})

export default function Page() {
  return <FacilitiesPage />
}
