"use client"

import { useMemo, useSyncExternalStore } from "react"

const TICK_MS = 60_000
let snapshot: number | null = null

function subscribe(onChange: () => void): () => void {
  const id = window.setInterval(() => {
    snapshot = Date.now()
    onChange()
  }, TICK_MS)
  return () => window.clearInterval(id)
}

function getSnapshot(): number {
  if (snapshot === null) snapshot = Date.now()
  return snapshot
}

/** Current time, ticking each minute; null on the server so hydration matches. */
function useNow(): Date | null {
  const ms = useSyncExternalStore<number | null>(subscribe, getSnapshot, () => null)
  return useMemo(() => (ms === null ? null : new Date(ms)), [ms])
}

export { useNow }
