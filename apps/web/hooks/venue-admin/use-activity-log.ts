"use client"

import {
  keepPreviousData,
  useInfiniteQuery,
  useMutation,
  useQuery,
} from "@tanstack/react-query"
import type { ListActivityLogQuery } from "@workspace/shared"
import { toast } from "sonner"

import { getApiErrorMessage } from "@/lib/api/api-error"
import {
  exportActivityLog,
  getActivityFilters,
  getActivityLog,
} from "@/lib/api/activity-log"
import { saveBlob } from "@/lib/download-blob"

const activityKey = (tenantId: string, query: ListActivityLogQuery) =>
  ["activity-log", tenantId, query] as const

/** Newest-first pages; the cursor is the previous page's last seq. */
function useActivityLog(
  tenantId: string | undefined,
  query: Omit<ListActivityLogQuery, "cursor">,
  /** False while the filters are invalid: keep showing the last good results. */
  enabled = true
) {
  return useInfiniteQuery({
    queryKey: activityKey(tenantId ?? "", query),
    queryFn: ({ pageParam }) =>
      getActivityLog(tenantId as string, {
        ...query,
        cursor: pageParam,
        limit: 50,
      }),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (last) => last.nextCursor ?? undefined,
    enabled: !!tenantId && enabled,
    placeholderData: keepPreviousData,
    staleTime: 15_000,
    retry: false,
  })
}

function useActivityFilterOptions(tenantId: string | undefined) {
  return useQuery({
    queryKey: ["activity-log-filters", tenantId ?? ""] as const,
    queryFn: () => getActivityFilters(tenantId as string),
    enabled: !!tenantId,
    staleTime: 60_000,
    retry: false,
  })
}

/** Downloads the entries that match the current filters as a CSV. */
function useExportActivityLog(tenantId: string | undefined) {
  return useMutation({
    mutationFn: (query: Omit<ListActivityLogQuery, "cursor" | "limit">) =>
      exportActivityLog(tenantId as string, query),
    retry: false,
    onSuccess: ({ blob, filename, truncated }) => {
      saveBlob(blob, filename)
      if (truncated)
        toast.warning(
          "Exported the newest 5,000 entries. Narrow the filters to get the rest."
        )
    },
    onError: (error) =>
      toast.error(
        getApiErrorMessage(error, "Couldn’t export the activity log.")
      ),
  })
}

export { useActivityFilterOptions, useActivityLog, useExportActivityLog }
