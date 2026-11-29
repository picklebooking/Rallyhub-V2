"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import {
  RiBankCardLine,
  RiCalendarLine,
  RiGroupLine,
  RiLayoutGridLine,
  RiListUnordered,
  RiPriceTag3Line,
  RiUserLine,
  RiDashboardLine,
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
        "flex min-h-11 items-center gap-3 rounded-[12px] px-3 text-sm font-medium text-hero-muted outline-none transition-colors hover:bg-hero-foreground/10 hover:text-hero-foreground focus-visible:ring-3 focus-visible:ring-ring/50",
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

type NavItem = {
  label: string
  path: string
  icon: typeof RiDashboardLine
  exact?: boolean
  /** False until the page ships; shown disabled rather than as a dead link. */
  ready: boolean
}

const NAV: NavItem[] = [
  { label: "Overview", path: "/venue-admin", icon: RiDashboardLine, exact: true, ready: true },
  { label: "Calendar", path: "/venue-admin/calendar", icon: RiCalendarLine, ready: true },
  { label: "Bookings", path: "/venue-admin/bookings", icon: RiListUnordered, ready: true },
  { label: "Payments", path: "/venue-admin/payments", icon: RiBankCardLine, ready: true },
  { label: "Courts", path: "/venue-admin/courts", icon: RiLayoutGridLine, ready: true },
  { label: "Rates and hours", path: "/venue-admin/rates", icon: RiPriceTag3Line, ready: true },
  { label: "Open Play", path: "/venue-admin/open-play", icon: RiGroupLine, ready: true },
  { label: "Team", path: "/venue-admin/team", icon: RiUserLine, ready: true },
]

function SoonItem({
  children,
  icon: Icon,
}: {
  children: string
  icon: typeof RiDashboardLine
}) {
  return (
    <div
      aria-disabled="true"
      className="flex min-h-11 items-center gap-3 rounded-[12px] px-3 text-sm font-medium text-hero-muted/60"
    >
      <Icon aria-hidden="true" className="size-[18px]" />
      <span className="flex-1">{children}</span>
      <span className="rounded-full border border-hero-foreground/20 px-2 py-0.5 text-[11px] font-medium text-hero-muted/70">
        Soon
      </span>
    </div>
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
        {NAV.map((item) =>
          item.ready ? (
            <NavLink
              active={
                item.exact
                  ? pathname === item.path
                  : pathname.startsWith(item.path)
              }
              badge={item.path === "/venue-admin/payments" ? toVerify : undefined}
              href={href(item.path)}
              icon={item.icon}
              key={item.path}
              onNavigate={onNavigate}
            >
              {item.label}
            </NavLink>
          ) : (
            <SoonItem icon={item.icon} key={item.path}>
              {item.label}
            </SoonItem>
          )
        )}
      </nav>
      <div className="flex items-center gap-3 border-t border-hero-foreground/15 px-1 pt-4">
        <AccountMenu
          contentClassName="site-theme font-workspace"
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
