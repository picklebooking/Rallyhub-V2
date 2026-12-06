"use client"

import { usePathname, useRouter, useSearchParams } from "next/navigation"
import { useMemo, useState } from "react"
import type { ListOpenPlayQuery } from "@workspace/shared"

import { localDayRange } from "@/components/open-play/open-play-dates"
import { OpenPlayFilters } from "@/components/open-play/open-play-filters"
import { OpenPlayIntro } from "@/components/open-play/open-play-intro"
import { OpenPlayList } from "@/components/open-play/open-play-list"
import { SiteFooter } from "@/components/site/shell/site-footer"
import { SiteHeader } from "@/components/site/shell/site-header"

function OpenPlayPage() {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()

  const date = searchParams.get("date") ?? ""
  const venueId = searchParams.get("venueId")
  const venueName = searchParams.get("venueName")
  const page = Math.max(Number(searchParams.get("page") ?? "1") || 1, 1)
  // One clock for every Today/Tomorrow label on the page.
  const [now] = useState(() => new Date())

  const query = useMemo<ListOpenPlayQuery>(
    () => ({
      page,
      ...(venueId ? { venueId } : {}),
      ...(date ? localDayRange(date) ?? {} : {}),
    }),
    [date, venueId, page]
  )

  function update(next: Record<string, string | null>) {
    const params = new URLSearchParams(searchParams.toString())
    for (const [key, value] of Object.entries(next)) {
      if (value) params.set(key, value)
      else params.delete(key)
    }
    router.replace(`${pathname}?${params.toString()}`, { scroll: false })
  }

  return (
    <>
      <SiteHeader
        announcement={{
          text: "Short a player? Share an Open Play link and fill the game",
          shortText: "Short a player? Try Open Play",
          href: "/open-play",
        }}
      />
      <main className="site-theme bg-background font-sans text-foreground">
        <div className="mx-auto max-w-[1280px] space-y-8 px-4 pt-10 pb-20 md:px-8 md:pt-14">
          <OpenPlayIntro />
          <OpenPlayFilters
            date={date}
            venueName={venueId ? (venueName ?? "Selected venue") : null}
            onDateChange={(value) => update({ date: value || null, page: null })}
            onClearVenue={() => update({ venueId: null, venueName: null, page: null })}
          />
          <OpenPlayList
            groupByDay={!(date && localDayRange(date))}
            now={now}
            query={query}
            onVenueClick={(id, name) => update({ venueId: id, venueName: name, page: null })}
            onPageChange={(next) => update({ page: String(next) })}
          />
        </div>
      </main>
      <SiteFooter />
    </>
  )
}

export { OpenPlayPage }
