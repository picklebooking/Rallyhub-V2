"use client"

import { useState } from "react"

import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@workspace/ui/components/empty"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@workspace/ui/components/select"
import { Skeleton } from "@workspace/ui/components/skeleton"

import { PaymentSettingsForm } from "@/components/venue-admin/payment-settings-form"
import { PendingReservations } from "@/components/venue-admin/pending-reservations"
import { QrUpload } from "@/components/venue-admin/qr-upload"
import { useManagedVenues } from "@/hooks/venue-admin/use-venue-admin"

function VenueAdminPage() {
  const managed = useManagedVenues()
  const [chosenId, setChosenId] = useState<string | null>(null)
  const venues = managed.data?.venues ?? []
  const venue = venues.find((v) => v.id === chosenId) ?? venues[0]

  return (
    <main className="flex flex-1 flex-col gap-6 p-4 md:p-8">
      <section className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
        <div className="space-y-1">
          <p className="text-muted-foreground text-sm">Venue admin</p>
          <h1 className="font-heading text-3xl font-semibold tracking-normal md:text-4xl">
            Payments
          </h1>
          <p className="text-muted-foreground max-w-prose text-sm">
            Set your rates and QR code, then check each reported payment against
            your account before confirming.
          </p>
        </div>
        {venues.length > 1 && venue ? (
          <Select onValueChange={setChosenId} value={venue.id}>
            <SelectTrigger aria-label="Venue" className="w-full md:w-64">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {venues.map((v) => (
                <SelectItem key={v.id} value={v.id}>
                  {v.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        ) : null}
      </section>

      {managed.isPending ? (
        <div className="space-y-3">
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-48 w-full" />
        </div>
      ) : managed.isError ? (
        <p className="text-destructive text-sm" role="alert">
          Couldn&apos;t load your venues. Refresh the page to try again.
        </p>
      ) : !venue ? (
        <Empty className="border">
          <EmptyHeader>
            <EmptyTitle>You don&apos;t manage a venue yet</EmptyTitle>
            <EmptyDescription>
              Venue owners and staff see their payment tools here.
            </EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        <>
          <PendingReservations key={`r-${venue.id}`} venueId={venue.id} />
          <div className="grid gap-6 lg:grid-cols-2">
            <QrUpload key={`q-${venue.id}`} venueId={venue.id} />
            <PaymentSettingsForm key={`p-${venue.id}`} venueId={venue.id} />
          </div>
        </>
      )}
    </main>
  )
}

export { VenueAdminPage }
