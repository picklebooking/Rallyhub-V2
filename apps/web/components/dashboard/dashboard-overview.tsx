"use client"

import Link from "next/link"
import { RiArrowRightLine } from "@remixicon/react"

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/card"
import { Skeleton } from "@workspace/ui/components/skeleton"

import { useDashboardUser } from "@/components/dashboard/dashboard-user-provider"
import {
  useManagedVenues,
  useVenueReservations,
} from "@/hooks/venue-admin/use-venue-admin"
import { awaitingCount } from "@/lib/venue-admin/review-view"

function getGreeting(): string {
  const hour = new Date(
    new Date().toLocaleString("en-US", { timeZone: "Asia/Manila" })
  ).getHours()

  if (hour >= 5 && hour < 12) return "Good morning"
  if (hour >= 12 && hour < 18) return "Good afternoon"
  return "Good evening"
}

function PaymentsCard({ venueId }: { venueId: string }) {
  const submitted = useVenueReservations(venueId, "PAYMENT_SUBMITTED")
  const count = awaitingCount(submitted.data?.reservations)

  return (
    <Card className="rounded-xl shadow-sm">
      <CardHeader>
        <CardDescription>Payments to verify</CardDescription>
        <CardTitle className="font-heading text-4xl font-semibold tabular-nums">
          {submitted.isPending ? <Skeleton className="h-10 w-12" /> : count}
        </CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        <p className="text-muted-foreground text-sm">
          {submitted.isError
            ? "Couldn't load payments."
            : count === 0
              ? "Nothing is waiting on you."
              : "Players who tapped “I’ve paid” and are waiting for confirmation."}
        </p>
        <Link
          className="text-primary inline-flex w-fit items-center gap-1 text-sm font-semibold outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/50"
          href="/venue-admin"
        >
          Review payments
          <RiArrowRightLine className="size-4" />
        </Link>
      </CardContent>
    </Card>
  )
}

function DashboardOverview() {
  const user = useDashboardUser()
  const managed = useManagedVenues()
  const venue = managed.data?.venues[0]

  return (
    <main className="flex flex-1 flex-col gap-6 p-4 md:p-8">
      <section className="space-y-1">
        <p className="text-muted-foreground text-sm">Overview</p>
        <h1 className="font-heading text-3xl font-semibold tracking-normal md:text-4xl">
          {getGreeting()}, {user.name.split(" ")[0]}
        </h1>
        {venue ? (
          <p className="text-muted-foreground text-sm">{venue.name}</p>
        ) : null}
      </section>

      {managed.isPending ? (
        <Skeleton className="h-40 w-full max-w-sm rounded-xl" />
      ) : venue ? (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          <PaymentsCard venueId={venue.id} />
        </div>
      ) : (
        <Card className="max-w-xl rounded-xl shadow-sm">
          <CardHeader>
            <CardTitle>No venue to manage yet</CardTitle>
            <CardDescription>
              When you are added to a venue, its payments and bookings show up
              here.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Link
              className="text-primary inline-flex items-center gap-1 text-sm font-semibold outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/50"
              href="/venues"
            >
              Browse courts
              <RiArrowRightLine className="size-4" />
            </Link>
          </CardContent>
        </Card>
      )}
    </main>
  )
}

export { DashboardOverview }
