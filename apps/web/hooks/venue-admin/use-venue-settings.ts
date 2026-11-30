"use client"

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import type {
  ProofUploadUrlRequest,
  UpdateVenueRequest,
} from "@workspace/shared"
import { toast } from "sonner"
import { getApiErrorMessage } from "@/lib/api/api-error"
import { uploadFileToUrl } from "@/lib/api/upload-file"
import {
  getVenue,
  getVenueImages,
  getVenueImageUploadUrl,
  removeVenueImage,
  saveVenueImage,
  updateVenue,
  type VenueImageKind,
} from "@/lib/api/venue-admin"

const detailKey = (id: string) => ["venue-detail", id] as const
const imagesKey = (id: string) => ["venue-images", id] as const

export function useVenueDetail(id: string) {
  return useQuery({
    queryKey: detailKey(id),
    queryFn: () => getVenue(id),
    staleTime: 30_000,
    retry: false,
  })
}
export function useVenueImages(id: string) {
  return useQuery({
    queryKey: imagesKey(id),
    queryFn: () => getVenueImages(id),
    staleTime: 4 * 60_000,
    retry: false,
  })
}
export function useSaveVenue(id: string) {
  const client = useQueryClient()
  return useMutation({
    mutationFn: (body: UpdateVenueRequest) => updateVenue(id, body),
    onSuccess: (venue) => {
      client.setQueryData(detailKey(id), venue)
      void client.invalidateQueries({ queryKey: ["managed-venues"] })
      void client.invalidateQueries({ queryKey: ["public-venues"] })
      void client.invalidateQueries({ queryKey: ["public-venue"] })
      toast.success("Venue details saved")
    },
    onError: (error) => toast.error(getApiErrorMessage(error)),
  })
}
export function useChangeVenueImage(id: string, kind: VenueImageKind) {
  const client = useQueryClient()
  return useMutation({
    mutationFn: async (file: File | null) => {
      if (!file) return removeVenueImage(id, kind)
      const link = await getVenueImageUploadUrl(id, kind, {
        contentType: file.type as ProofUploadUrlRequest["contentType"],
        sizeBytes: file.size,
      })
      await uploadFileToUrl(link.uploadUrl, file)
      return saveVenueImage(id, kind, link.key)
    },
    onSuccess: (images) => {
      client.setQueryData(imagesKey(id), images)
      void client.invalidateQueries({ queryKey: detailKey(id) })
      void client.invalidateQueries({ queryKey: ["public-venues"] })
      void client.invalidateQueries({ queryKey: ["public-venue"] })
      toast.success(kind === "cover" ? "Cover photo updated" : "Logo updated")
    },
    onError: (error) => toast.error(getApiErrorMessage(error)),
  })
}
