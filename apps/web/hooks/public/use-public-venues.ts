"use client"
import { useQuery } from "@tanstack/react-query"
import { listPublicVenues } from "@/lib/api/public-venues"
export function usePublicVenues() {
  return useQuery({
    queryKey: ["public-venues"],
    queryFn: listPublicVenues,
    staleTime: 60_000,
    retry: false,
  })
}
