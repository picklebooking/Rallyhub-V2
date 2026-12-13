"use client"

import Link from "next/link"
import { ChevronRightIcon } from "lucide-react"
import { useVenueReviews } from "@/hooks/public/use-venue-reviews"
import { Stars } from "./stars"

/** All the venue page shows of its reviews: the stars, leading to their page. */
function RatingLink({ slug }: { slug: string }) {
  const query = useVenueReviews(slug)
  const average = query.data?.average ?? null
  const count = query.data?.count ?? 0
  const label =
    average === null
      ? query.isSuccess
        ? "No reviews yet"
        : "Reviews"
      : `${average.toFixed(1)} out of 5 from ${count} ${count === 1 ? "review" : "reviews"}`

  return (
    <Link
      aria-label={`${label}. See reviews`}
      className="group inline-flex min-h-11 w-fit items-center gap-2 rounded-md text-sm font-semibold outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
      href={`/venues/${encodeURIComponent(slug)}/reviews`}
    >
      <Stars className="text-[18px]" value={average ?? 0} />
      {average === null ? (
        <span className="font-normal text-muted-foreground">{label}</span>
      ) : (
        <>
          {average.toFixed(1)}
          <span className="font-normal text-muted-foreground">({count})</span>
        </>
      )}
      <ChevronRightIcon
        aria-hidden="true"
        className="size-4 text-muted-foreground transition-transform group-hover:translate-x-0.5"
      />
    </Link>
  )
}

export { RatingLink }
