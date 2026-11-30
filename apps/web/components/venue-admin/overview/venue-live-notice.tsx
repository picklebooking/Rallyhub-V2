"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { CircleCheckBigIcon, XIcon } from "lucide-react"

import { Button } from "@workspace/ui/components/button"

import { BTN } from "@/components/venue-admin/overview/button-styles"
import { Banner } from "@/components/venue-admin/ui"
import {
  showLiveNotice,
  type LiveState,
} from "@/lib/venue-admin/setup-checklist"

const key = (venueId: string) => `rallyhub.venue-setup.${venueId}`

function read(venueId: string): LiveState {
  try {
    const raw = window.localStorage.getItem(key(venueId))
    const parsed = raw ? (JSON.parse(raw) as Partial<LiveState>) : {}
    return { sawPending: !!parsed.sawPending, dismissed: !!parsed.dismissed }
  } catch {
    return { sawPending: false, dismissed: false }
  }
}

function write(venueId: string, state: LiveState) {
  try {
    window.localStorage.setItem(key(venueId), JSON.stringify(state))
  } catch {
    /* Storage can be blocked; the message just won't persist. */
  }
}

/**
 * One-time "you're live" message. Render it with `key={venue.id}` so state is
 * per venue. It only runs after client data has loaded, so reading storage in
 * the initial state never touches server rendering.
 */
function VenueLiveNotice({
  venue,
}: {
  venue: { id: string; slug: string; name: string; status: string }
}) {
  const [state, setState] = useState<LiveState>(() => {
    const stored = read(venue.id)
    return {
      ...stored,
      sawPending: stored.sawPending || venue.status === "PENDING",
    }
  })

  useEffect(() => {
    if (venue.status === "PENDING") write(venue.id, state)
  }, [venue.id, venue.status, state])

  if (!showLiveNotice(venue.status, state)) return null

  return (
    <Banner
      actions={
        <>
          <Button asChild className={BTN}>
            <Link href={`/venues/${venue.slug}`}>See your public page</Link>
          </Button>
          <Button
            aria-label="Dismiss"
            className="size-9 rounded-lg border-0 bg-transparent shadow-none hover:bg-card/60"
            onClick={() => {
              const next = { ...state, dismissed: true }
              write(venue.id, next)
              setState(next)
            }}
            size="icon"
            type="button"
            variant="ghost"
          >
            <XIcon aria-hidden="true" />
          </Button>
        </>
      }
      description={`${venue.name} is public. Players can find it and book courts now.`}
      icon={<CircleCheckBigIcon />}
      title="You're live"
    />
  )
}

export { VenueLiveNotice }
