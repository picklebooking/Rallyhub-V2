"use client"

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react"

import {
  SAMPLE_VENUES,
  type SampleVenue,
  type VenueFilter,
} from "./sample-venues"

type HomeFilterValue = {
  /** Currently active venue filters (a venue must match all of them). */
  activeFilters: readonly VenueFilter[]
  toggleFilter: (filter: VenueFilter) => void
  clearFilters: () => void
  /** Selected day offset from today: 0 = today, 1 = tomorrow, 2 and 3 = the days after. */
  selectedDay: number
  setSelectedDay: (day: number) => void
  /** Sample venues matching every active filter. */
  matchingVenues: readonly SampleVenue[]
  matchCount: number
  totalCount: number
  /** True only while the venues rail is showing sample venues. The hero filter chips render only then. */
  venuesAreSample: boolean
  setVenuesAreSample: (value: boolean) => void
}

const HomeFilterContext = createContext<HomeFilterValue | null>(null)

function HomeFilterProvider({ children }: { children: ReactNode }) {
  const [activeFilters, setActiveFilters] = useState<readonly VenueFilter[]>([])
  const [selectedDay, setSelectedDay] = useState(0)
  const [venuesAreSample, setVenuesAreSample] = useState(false)

  const toggleFilter = useCallback((filter: VenueFilter) => {
    setActiveFilters((current) =>
      current.includes(filter)
        ? current.filter((f) => f !== filter)
        : [...current, filter]
    )
  }, [])
  const clearFilters = useCallback(() => setActiveFilters([]), [])

  const value = useMemo<HomeFilterValue>(() => {
    const matchingVenues = SAMPLE_VENUES.filter((venue) =>
      activeFilters.every((filter) => venue.tags.includes(filter))
    )
    return {
      activeFilters,
      toggleFilter,
      clearFilters,
      selectedDay,
      setSelectedDay,
      matchingVenues,
      matchCount: matchingVenues.length,
      totalCount: SAMPLE_VENUES.length,
      venuesAreSample,
      setVenuesAreSample,
    }
  }, [activeFilters, clearFilters, selectedDay, toggleFilter, venuesAreSample])

  return (
    <HomeFilterContext.Provider value={value}>
      {children}
    </HomeFilterContext.Provider>
  )
}

/** Throws outside a HomeFilterProvider. Use `useOptionalHomeFilters` when the provider may be absent. */
function useHomeFilters(): HomeFilterValue {
  const value = useContext(HomeFilterContext)
  if (!value) {
    throw new Error("useHomeFilters must be used inside HomeFilterProvider")
  }
  return value
}

function useOptionalHomeFilters(): HomeFilterValue | null {
  return useContext(HomeFilterContext)
}

export {
  HomeFilterProvider,
  useHomeFilters,
  useOptionalHomeFilters,
  type HomeFilterValue,
}
