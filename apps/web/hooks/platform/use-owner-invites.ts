"use client"

import { useQuery } from "@tanstack/react-query"

import { inviteErrorStatus, listOwnerInvites } from "@/lib/api/owner-invites"
import { inviteFailure } from "@/lib/platform/owner-invites"

/**
 * The list holds emails and private notes, so it overrides the app defaults:
 * checked again on every focus and dropped as soon as the page is left.
 */
function useOwnerInvites(userId: string, enabled: boolean) {
  return useQuery({
    queryKey: ["platform", "owner-invites", userId],
    queryFn: listOwnerInvites,
    enabled,
    staleTime: 0,
    gcTime: 0,
    refetchOnWindowFocus: "always",
    retry: (count, error) =>
      count < 1 && inviteFailure(inviteErrorStatus(error)) === "uncertain",
  })
}

export { useOwnerInvites }
