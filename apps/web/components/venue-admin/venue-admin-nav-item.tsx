"use client"

import Link from "next/link"
import { RiBankCardLine } from "@remixicon/react"

import {
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@workspace/ui/components/sidebar"

import {
  useManagedVenues,
  useVenueReservations,
} from "@/hooks/venue-admin/use-venue-admin"
import { awaitingCount } from "@/lib/venue-admin/review-view"

/** Shown only to people who manage a venue; the badge counts payments to verify. */
function VenueAdminNavItem({ pathname }: { pathname: string }) {
  const managed = useManagedVenues()
  const venueId = managed.data?.venues[0]?.id
  // One request per sidebar mount (30 s cache); never polled.
  const submitted = useVenueReservations(venueId, "PAYMENT_SUBMITTED")

  if (!venueId) return null
  const count = awaitingCount(submitted.data?.reservations)

  return (
    <SidebarMenuItem className="group-data-[collapsible=icon]:flex group-data-[collapsible=icon]:w-full group-data-[collapsible=icon]:justify-center">
      <SidebarMenuButton
        asChild
        className="group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:gap-0"
        isActive={pathname.startsWith("/venue-admin")}
        tooltip="Payments"
      >
        <Link href="/venue-admin">
          <RiBankCardLine className="size-5" />
          <span className="group-data-[collapsible=icon]:hidden [[data-collapsible=icon]_&]:hidden">
            Payments
          </span>
        </Link>
      </SidebarMenuButton>
      {count > 0 ? (
        <SidebarMenuBadge aria-label={`${count} payments awaiting verification`}>
          {count}
        </SidebarMenuBadge>
      ) : null}
    </SidebarMenuItem>
  )
}

export { VenueAdminNavItem }
