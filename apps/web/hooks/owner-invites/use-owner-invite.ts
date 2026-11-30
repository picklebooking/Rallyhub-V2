"use client"

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import type { RedeemOwnerInviteRequest } from "@workspace/shared"
import { managedVenuesKey } from "@/hooks/venue-admin/use-venue-admin"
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
  const client = useQueryClient()
  return useMutation({
    mutationFn: (body: RedeemOwnerInviteRequest) => redeemOwnerInvite(body),
    retry: false,
    // The new business must show up in the workspace on arrival. The list is
    // cached for minutes (possibly as an empty list), so refetch before the
    // caller navigates; mutateAsync waits for this to settle.
    onSuccess: () => client.invalidateQueries({ queryKey: managedVenuesKey }),
  })
}

export { useInvitePreview, useRedeemInvite }
