import { Suspense } from "react"

import { OpenPlayPage } from "@/components/open-play/open-play-page"

import { pageMetadata } from "@/lib/site/seo"

export const metadata = pageMetadata({
  title: "Open Play",
  description: "Find pickleball games with open seats and join other players.",
  path: "/open-play",
})

export default function Page() {
  return (
    <Suspense>
      <OpenPlayPage />
    </Suspense>
  )
}
