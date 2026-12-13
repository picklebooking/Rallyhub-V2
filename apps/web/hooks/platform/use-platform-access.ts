"use client"

import { useQuery } from "@tanstack/react-query"

import { getPlatformAccess } from "@/lib/api/platform"

/** Only decides whether to offer the link; the API guards every admin route. */
function usePlatformAccess() {
  return useQuery({
    queryKey: ["platform-access"],
    queryFn: getPlatformAccess,
    staleTime: 5 * 60_000,
    retry: false,
  })
}

export { usePlatformAccess }
