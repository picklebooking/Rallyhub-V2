"use client"

import { useMemo } from "react"

import { useOpenPlayListings } from "@/hooks/open-play/use-open-play-listings"
import { homeOpenPlayQuery } from "@/lib/open-play/home-query"

/** Upcoming public Open Play games for the home page. Every caller shares one request. */
function useHomeOpenPlay() {
  const query = useMemo(() => homeOpenPlayQuery(new Date()), [])
  return { ...useOpenPlayListings(query), from: query.from }
}

export { useHomeOpenPlay }
