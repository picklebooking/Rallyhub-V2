"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import {
  RiBankCardLine,
  RiDashboardLine,
  RiSettings3Line,
} from "@remixicon/react"

import { cn } from "@workspace/ui/lib/utils"

import { AccountMenu } from "@/components/auth/account-menu"
import { useDashboardUser } from "@/components/dashboard/dashboard-user-provider"
import { useSelectedVenue } from "@/components/venue-admin/shell/use-selected-venue"
import { VenueSwitcher } from "@/components/venue-admin/shell/venue-switcher"
import { useVenueDashboard } from "@/hooks/venue-admin/use-venue-dashboard"
import { withVenueParam } from "@/lib/venue-admin/selected-venue"

function BrandMark() {
  return (
    <Link
      className="flex items-center gap-2.5 rounded-lg px-2 text-hero-foreground outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
      href="/venue-admin"
    >
      <span className="grid size-8 place-items-center rounded-[10px] bg-ball text-ball-foreground">
        <svg
          aria-hidden="true"
          className="size-[18px] fill-none stroke-current"
          strokeLinecap="round"
          strokeWidth="2.2"
          viewBox="0 0 24 24"
        >
          <circle cx="12" cy="12" r="8" />
          <path d="M5 9c4 1 10 1 14 0M5 15c4-1 10-1 14 0" />
        </svg>
      </span>
      <span className="font-heading text-lg font-semibold tracking-[-0.02em]">
        RallyHub
      </span>
    </Link>
  )
}

function NavLink({
  active,
  badge,
  children,
  href,
  icon: Icon,
  onNavigate,
}: {
  active: boolean
  badge?: number
  children: string
  href: string
  icon: typeof RiDashboardLine
  onNavigate?: () => void
}) {
  return (
    <Link
      aria-current={active ? "page" : undefined}
      className={cn(
        "flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm font-medium text-hero-muted outline-none transition-colors hover:bg-hero-foreground/10 hover:text-hero-foreground focus-visible:ring-3 focus-visible:ring-ring/50",
        active && "bg-hero-foreground/10 text-hero-foreground"
      )}
      href={href}
      onClick={onNavigate}
    >
      <Icon aria-hidden="true" className="size-[18px]" />
      <span className="flex-1">{children}</span>
      {badge ? (
        <span
          aria-label={`${badge} payments to verify`}
          className="grid h-[22px] min-w-[22px] place-items-center rounded-full bg-ball px-1.5 text-xs font-semibold text-ball-foreground tabular-nums"
        >
          {badge}
        </span>
      ) : null}
    </Link>
  )
}

/** Shared by the desktop sidebar and the mobile menu. */
function SidebarBody({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname()
  const user = useDashboardUser()
  const { venue, venues } = useSelectedVenue()
  const dashboard = useVenueDashboard(venue?.id)
  const toVerify = dashboard.data?.kpis.paymentsToVerify.count ?? 0
  const href = (path: string) => withVenueParam(path, venue?.id, venues.length)

  return (
    <div className="flex h-full flex-col gap-6">
      <BrandMark />
      <VenueSwitcher />
      <nav aria-label="Venue workspace" className="flex flex-1 flex-col gap-1">
        <NavLink
          active={pathname === "/venue-admin"}
          href={href("/venue-admin")}
          icon={RiDashboardLine}
          onNavigate={onNavigate}
        >
          Overview
        </NavLink>
        <NavLink
          active={pathname.startsWith("/venue-admin/payments")}
          badge={toVerify}
          href={href("/venue-admin/payments")}
          icon={RiBankCardLine}
          onNavigate={onNavigate}
        >
          Payments
        </NavLink>
        <NavLink
          active={pathname.startsWith("/settings")}
          href="/settings"
          icon={RiSettings3Line}
          onNavigate={onNavigate}
        >
          Settings
        </NavLink>
      </nav>
      <div className="flex items-center gap-3 border-t border-hero-foreground/15 px-1 pt-4">
        <AccountMenu
          contentClassName="site-theme font-sans"
          email={user.email}
          imageUrl={user.imageUrl}
          name={user.name}
        />
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-hero-foreground">
            {user.name}
          </p>
          <p className="truncate text-xs text-hero-muted">{user.email}</p>
        </div>
      </div>
    </div>
  )
}

export { BrandMark, SidebarBody }
