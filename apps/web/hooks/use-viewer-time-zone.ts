"use client"

import { useSyncExternalStore } from "react"

function subscribe(): () => void {
  return () => {}
}

function getZone(): string | null {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || null
  } catch {
    return null
  }
}

/**
 * The browser's IANA time zone, or `null` on the server and during hydration
 * so server and client render the same text first.
 */
function useViewerTimeZone(): string | null {
  return useSyncExternalStore(subscribe, getZone, () => null)
}

export { useViewerTimeZone }
