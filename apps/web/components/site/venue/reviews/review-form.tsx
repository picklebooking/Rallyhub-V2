"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import { motion } from "framer-motion"
import { StarIcon } from "lucide-react"
import { Controller, useForm } from "react-hook-form"
import type { MyVenueReviewResponse, ReviewTag } from "@workspace/shared"
import { Button } from "@workspace/ui/components/button"
import { Textarea } from "@workspace/ui/components/textarea"
import { cn } from "@workspace/ui/lib/utils"
import { useReviewMutations } from "@/hooks/public/use-venue-reviews"
import { getApiErrorMessage } from "@/lib/api/api-error"
import { REVIEW_TAG_LABELS } from "@/lib/booking/review-tags"
import { reviewSchema, type ReviewFormValues } from "@/lib/validations/review"

const TAGS = Object.keys(REVIEW_TAG_LABELS) as ReviewTag[]

/** Stars, quick tags and an optional comment; also used to edit. */
function ReviewForm({
  slug,
  review,
  onDone,
}: {
  slug: string
  review: MyVenueReviewResponse["review"]
  onDone: () => void
}) {
  const { save } = useReviewMutations(slug)
  const form = useForm<ReviewFormValues>({
    resolver: zodResolver(reviewSchema),
    defaultValues: {
      rating: review?.rating ?? 0,
      tags: review?.tags ?? [],
      comment: review?.comment ?? "",
    },
  })
  const { errors } = form.formState

  return (
    <motion.form
      animate={{ opacity: 1, y: 0 }}
      className="flex flex-col gap-4 rounded-2xl border border-border p-4"
      initial={{ opacity: 0, y: 10 }}
      noValidate
      onSubmit={form.handleSubmit((values) =>
        save.mutate(values, { onSuccess: onDone })
      )}
    >
      <Controller
        control={form.control}
        name="rating"
        render={({ field }) => (
          <div aria-label="Your rating" className="flex" role="group">
            {[1, 2, 3, 4, 5].map((n) => (
              <button
                aria-label={`${n} ${n === 1 ? "star" : "stars"}`}
                aria-pressed={field.value === n}
                className="grid size-12 place-items-center rounded-full transition-transform outline-none focus-visible:ring-3 focus-visible:ring-ring/50 active:scale-90"
                key={n}
                onClick={() => field.onChange(n)}
                type="button"
              >
                <StarIcon
                  aria-hidden="true"
                  className={cn(
                    "size-8 transition-colors",
                    n <= field.value
                      ? "fill-ball text-ball-deep"
                      : "text-muted-foreground/50"
                  )}
                />
              </button>
            ))}
          </div>
        )}
      />
      {errors.rating ? (
        <p className="text-sm text-destructive" role="alert">
          {errors.rating.message}
        </p>
      ) : null}
      <Controller
        control={form.control}
        name="tags"
        render={({ field }) => (
          <div
            aria-label="Quick tags"
            className="flex flex-wrap gap-2"
            role="group"
          >
            {TAGS.map((tag) => {
              const on = field.value.includes(tag)
              return (
                <button
                  aria-pressed={on}
                  className={cn(
                    "min-h-11 rounded-full border px-4 text-sm transition-[color,background-color,transform] outline-none focus-visible:ring-3 focus-visible:ring-ring/50 active:scale-95",
                    on
                      ? "border-foreground bg-foreground text-background"
                      : "border-border hover:bg-muted"
                  )}
                  key={tag}
                  onClick={() =>
                    field.onChange(
                      on
                        ? field.value.filter((value) => value !== tag)
                        : [...field.value, tag]
                    )
                  }
                  type="button"
                >
                  {REVIEW_TAG_LABELS[tag]}
                </button>
              )
            })}
          </div>
        )}
      />
      <label className="flex flex-col gap-1.5 text-sm font-semibold">
        Comment (optional)
        <Textarea
          className="min-h-24 text-base font-normal"
          {...form.register("comment")}
        />
      </label>
      {errors.comment ? (
        <p className="text-sm text-destructive" role="alert">
          {errors.comment.message}
        </p>
      ) : null}
      {save.isError ? (
        <p className="text-sm text-destructive" role="alert">
          {getApiErrorMessage(save.error, "We couldn’t save your review.")}
        </p>
      ) : null}
      <Button
        className="h-12 rounded-full font-semibold"
        disabled={save.isPending}
        type="submit"
      >
        {save.isPending ? "Posting…" : review ? "Save changes" : "Post review"}
      </Button>
    </motion.form>
  )
}

export { ReviewForm }
