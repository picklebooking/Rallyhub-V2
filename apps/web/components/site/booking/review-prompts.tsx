"use client"

import Link from "next/link"
import { StarIcon } from "lucide-react"
import { Button } from "@workspace/ui/components/button"
import { useReviewPrompts } from "@/hooks/public/use-venue-reviews"

/** Past visits that have no review yet. Quiet while loading or on error. */
function ReviewPrompts() {
  const query = useReviewPrompts()
  if (query.isPending || query.isError || !query.data.venues.length) return null
  return (
    <section aria-labelledby="review-prompts" className="mb-10">
      <h2
        className="mb-3 font-heading text-xl font-semibold md:text-2xl"
        id="review-prompts"
      >
        How was your game?
      </h2>
      <ul className="grid gap-3 sm:grid-cols-2">
        {query.data.venues.map((venue) => (
          <li
            className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-border bg-card p-4"
            key={venue.slug}
          >
            <div>
              <p className="font-semibold">{venue.name}</p>
              <p className="text-sm text-muted-foreground">
                Played{" "}
                {new Date(venue.playedAt).toLocaleDateString("en-PH", {
                  month: "short",
                  day: "numeric",
                })}
              </p>
            </div>
            <Button asChild className="min-h-11 rounded-full px-5">
              <Link href={`/venues/${venue.slug}/reviews`}>
                <StarIcon
                  aria-hidden="true"
                  className="size-4"
                  data-icon="inline-start"
                />
                Rate your visit
              </Link>
            </Button>
          </li>
        ))}
      </ul>
    </section>
  )
}

export { ReviewPrompts }
