"use client"

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react"

const MIN_SPOTS = 1
const MAX_SPOTS = 7

/** Sample hourly price in PHP. Evening hours cost more. Not real pricing. */
function samplePrice(hour: number): number {
  return hour >= 17 ? 400 : 300
}

/** Picked hours are keyed `${courtIndex}-${hour}`. */
function hourOfKey(key: string): number {
  return Number(key.split("-")[1])
}

type SlotSelectionValue = {
  /** Number of hours currently selected. */
  hours: number
  /** Sample total in PHP for the selected hours. */
  totalPhp: number
  openPlay: boolean
  /** Spots to share when Open Play is on. */
  spots: number
  /** Selected hour keys, `${courtIndex}-${hour}`. */
  picked: ReadonlySet<string>
  toggleHour: (key: string) => void
  clearHours: () => void
  setOpenPlay: (on: boolean) => void
  setSpots: (spots: number) => void
}

const SlotSelectionContext = createContext<SlotSelectionValue | null>(null)

function SlotSelectionProvider({ children }: { children: ReactNode }) {
  const [picked, setPicked] = useState<ReadonlySet<string>>(new Set())
  const [openPlay, setOpenPlay] = useState(false)
  const [spots, setSpotsState] = useState(3)

  const toggleHour = useCallback((key: string) => {
    setPicked((prev) => {
      const next = new Set(prev)
      if (!next.delete(key)) next.add(key)
      return next
    })
  }, [])
  const clearHours = useCallback(() => setPicked(new Set()), [])
  const setSpots = useCallback(
    (next: number) =>
      setSpotsState(Math.min(MAX_SPOTS, Math.max(MIN_SPOTS, next))),
    []
  )

  const value = useMemo<SlotSelectionValue>(() => {
    let totalPhp = 0
    for (const key of picked) totalPhp += samplePrice(hourOfKey(key))
    return {
      hours: picked.size,
      totalPhp,
      openPlay,
      spots,
      picked,
      toggleHour,
      clearHours,
      setOpenPlay,
      setSpots,
    }
  }, [clearHours, openPlay, picked, setSpots, spots, toggleHour])

  return (
    <SlotSelectionContext.Provider value={value}>
      {children}
    </SlotSelectionContext.Provider>
  )
}

/** Throws outside a SlotSelectionProvider. Use `useOptionalSlotSelection` when the provider may be absent. */
function useSlotSelection(): SlotSelectionValue {
  const value = useContext(SlotSelectionContext)
  if (!value) {
    throw new Error(
      "useSlotSelection must be used inside SlotSelectionProvider"
    )
  }
  return value
}

function useOptionalSlotSelection(): SlotSelectionValue | null {
  return useContext(SlotSelectionContext)
}

export {
  MAX_SPOTS,
  MIN_SPOTS,
  SlotSelectionProvider,
  samplePrice,
  useOptionalSlotSelection,
  useSlotSelection,
  type SlotSelectionValue,
}
