"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { RiCloseLine, RiCheckboxCircleLine } from "@remixicon/react"

import { Button } from "@workspace/ui/components/button"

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
    <div
      className="flex items-start gap-3 rounded-[24px] border border-border bg-card p-5"
      role="status"
    >
      <RiCheckboxCircleLine
        aria-hidden="true"
        className="mt-0.5 size-6 shrink-0 text-success-soft-foreground"
      />
      <div className="flex min-w-0 flex-1 flex-col gap-2">
        <p className="font-semibold">You&apos;re live</p>
        <p className="text-sm text-muted-foreground">
          {venue.name} is public. Players can find it and book courts now.
        </p>
        <div>
          <Button
            asChild
            className="min-h-11 rounded-full px-5"
            variant="outline"
          >
            <Link href={`/venues/${venue.slug}`}>See your public page</Link>
          </Button>
        </div>
      </div>
      <Button
        aria-label="Dismiss"
        className="min-h-11 min-w-11 rounded-full"
        onClick={() => {
          const next = { ...state, dismissed: true }
          write(venue.id, next)
          setState(next)
        }}
        size="icon"
        type="button"
        variant="ghost"
      >
        <RiCloseLine />
      </Button>
    </div>
  )
}

export { VenueLiveNotice }
