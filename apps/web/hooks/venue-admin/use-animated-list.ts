"use client"

import { useEffect, useState } from "react"

import { mergeEntries, type Entry } from "@/lib/venue-admin/overview-view"

/**
 * The list to render, with removed items kept for `exitMs` and flagged as
 * leaving so the row can animate out. Pass an array whose identity only
 * changes when its contents do (memoize it).
 */
function useAnimatedList<T>(
  items: readonly T[],
  getKey: (item: T) => string,
  exitMs = 450
): Entry<T>[] {
  const [entries, setEntries] = useState(() =>
    mergeEntries<T>([], items, getKey, false)
  )
  const [seen, setSeen] = useState(items)
  if (items !== seen) {
    setSeen(items)
    setEntries(mergeEntries(entries, items, getKey, true))
  }

  const hasLeaving = entries.some((entry) => entry.leaving)
  useEffect(() => {
    if (!hasLeaving) return
    const timer = window.setTimeout(
      () => setEntries((all) => all.filter((entry) => !entry.leaving)),
      exitMs
    )
    return () => window.clearTimeout(timer)
  }, [hasLeaving, entries, exitMs])

  return entries
}

export { useAnimatedList }
