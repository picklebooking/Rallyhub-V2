"use client"

import { useMutation, useQuery } from "@tanstack/react-query"
import type { RedeemOwnerInviteRequest } from "@workspace/shared"
import {
  OwnerInviteApiError,
  previewOwnerInvite,
  redeemOwnerInvite,
} from "@/lib/api/owner-invites"

/** Checks an invite before the visitor signs in. Never retried: a bad invite stays bad. */
function useInvitePreview(token: string | null) {
  return useQuery({
    queryKey: ["owner-invite-preview", token],
    queryFn: () => previewOwnerInvite({ token: token! }),
    enabled: !!token,
    retry: (count, error) =>
      !(error instanceof OwnerInviteApiError) && count < 2,
    staleTime: 60_000,
  })
}

function useRedeemInvite() {
  return useMutation({
    mutationFn: (body: RedeemOwnerInviteRequest) => redeemOwnerInvite(body),
    retry: false,
  })
}

export { useInvitePreview, useRedeemInvite }
