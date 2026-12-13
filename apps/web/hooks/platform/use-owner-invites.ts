"use client"

import { useEffect } from "react"
import { useQuery, useQueryClient } from "@tanstack/react-query"

import { inviteErrorStatus, listOwnerInvites } from "@/lib/api/owner-invites"
import { inviteFailure } from "@/lib/platform/owner-invites"
import { refetchFresh, refetchOnReturn } from "@/lib/platform/refetch-fresh"

/**
 * The list holds emails and private notes, so it overrides the app defaults:
 * checked again on every focus and dropped as soon as the page is left.
 */
function useOwnerInvites(userId: string, enabled: boolean) {
  const client = useQueryClient()
  const queryKey = ["platform", "owner-invites", userId]
  const query = useQuery({
    queryKey,
    queryFn: listOwnerInvites,
    enabled,
    staleTime: 0,
    gcTime: 0,
    // Handled by refetchOnReturn below.
    refetchOnWindowFocus: false,
    retry: (count, error) =>
      count < 1 && inviteFailure(inviteErrorStatus(error)) === "uncertain",
  })
  useEffect(() => {
    if (!enabled) return
    return refetchOnReturn(
      client,
      ["platform", "owner-invites", userId],
      window,
      document
    )
  }, [client, enabled, userId])

  return {
    ...query,
    refresh: (): void => {
      void refetchFresh(client, queryKey)
    },
  }
}

export { useOwnerInvites }
