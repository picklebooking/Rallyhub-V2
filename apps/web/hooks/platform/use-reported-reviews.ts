"use client"

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"

import { getApiErrorMessage } from "@/lib/api/api-error"
import {
  getReportedReviews,
  keepReportedReview,
  removeReportedReview,
} from "@/lib/api/reviews"

function useReportedReviews(userId: string) {
  return useQuery({
    queryKey: ["platform", "reported-reviews", userId],
    queryFn: getReportedReviews,
    staleTime: 0,
    gcTime: 0,
    retry: false,
  })
}

function useModerateReview() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: ({ id, remove }: { id: string; remove: boolean }) =>
      remove ? removeReportedReview(id) : keepReportedReview(id),
    retry: false,
    onSuccess: () =>
      client.invalidateQueries({ queryKey: ["platform", "reported-reviews"] }),
    onError: (error) => toast.error(getApiErrorMessage(error)),
  })
}

export { useModerateReview, useReportedReviews }
