"use client"

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import type { RedeemOwnerInviteRequest } from "@workspace/shared"
import { managedVenuesKey } from "@/hooks/venue-admin/use-venue-admin"
import {
  OwnerInviteApiError,
  previewOwnerInvite,
  redeemOwnerInvite,
} from "@/lib/api/owner-invites"
import { uploadFileToUrl } from "@/lib/api/reservations"
import {
  getQrUploadUrl,
  getVenueImageUploadUrl,
  putPaymentQr,
  saveVenueImage,
  type VenueImageKind,
} from "@/lib/api/venue-admin"
import { isReceiptImageType } from "@/lib/validations/reservation-proof"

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

/**
 * Uploads the payment QR picked during onboarding, once the venue exists. Same
 * three requests as the payment settings upload; the caller owns the messaging
 * because a failure here must not block reaching the dashboard.
 */
function useOnboardingQrUpload() {
  return useMutation({
    mutationFn: async ({ venueId, file }: { venueId: string; file: File }) => {
      const contentType = file.type
      if (!isReceiptImageType(contentType))
        throw new Error("Choose a JPEG, PNG or WebP image.")
      const link = await getQrUploadUrl(venueId, {
        contentType,
        sizeBytes: file.size,
      })
      await uploadFileToUrl(link.uploadUrl, file)
      return putPaymentQr(venueId, link.key)
    },
    retry: false,
  })
}

/**
 * Uploads the logo or cover picked during onboarding, once the venue exists.
 * Same upload-url, PUT file, save-key sequence as the venue settings page; the
 * caller owns the messaging so one failed image never blocks the dashboard.
 */
function useOnboardingImageUpload() {
  return useMutation({
    mutationFn: async ({
      venueId,
      kind,
      file,
    }: {
      venueId: string
      kind: VenueImageKind
      file: File
    }) => {
      const contentType = file.type
      if (!isReceiptImageType(contentType))
        throw new Error("Choose a JPEG, PNG or WebP image.")
      const link = await getVenueImageUploadUrl(venueId, kind, {
        contentType,
        sizeBytes: file.size,
      })
      await uploadFileToUrl(link.uploadUrl, file)
      return saveVenueImage(venueId, kind, link.key)
    },
    retry: false,
  })
}

export {
  useInvitePreview,
  useOnboardingImageUpload,
  useOnboardingQrUpload,
  useRedeemInvite,
}
