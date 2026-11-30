"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { ArrowUpRightIcon, CircleHelpIcon } from "lucide-react"

import { cn } from "@workspace/ui/lib/utils"

import { RallyHubLogo } from "@/components/site/shell/logo"
import {
  NAV_GROUPS,
  PAYMENTS_PATH,
  SETTINGS_ITEM,
  isActivePath,
  type NavItem,
} from "@/components/venue-admin/shell/nav-config"
import { useSelectedVenue } from "@/components/venue-admin/shell/use-selected-venue"
import { VenueSwitcher } from "@/components/venue-admin/shell/venue-switcher"
import { ComingSoonBadge } from "@/components/venue-admin/ui/coming-soon-badge"
import { useVenueDashboard } from "@/hooks/venue-admin/use-venue-dashboard"
import { withVenueParam } from "@/lib/venue-admin/selected-venue"

const NAV_CLASS =
  "flex h-[38px] whitespace-nowrap items-center gap-[11px] rounded-lg px-2.5 font-medium text-muted-foreground outline-none transition-colors hover:bg-tray hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/40"

function BrandMark({ href }: { href: string }): React.JSX.Element {
  return (
    <Link
      aria-label="RallyHub dashboard home"
      className="flex items-center rounded-lg px-2 pb-4 outline-none focus-visible:ring-3 focus-visible:ring-ring/40"
      href={href}
    >
      <RallyHubLogo
        className="gap-[9px] text-[20px] font-bold tracking-[-0.02em] md:gap-[9px] md:text-[20px]"
        size={22}
      />
    </Link>
  )
}

function NavLink({
  item,
  active,
  href,
  count,
  onNavigate,
}: {
  item: NavItem
  active: boolean
  href: string
  count?: number
  onNavigate?: () => void
}): React.JSX.Element {
  const Icon = item.icon
  return (
    <Link
      aria-current={active ? "page" : undefined}
      className={cn(
        NAV_CLASS,
        active &&
          "bg-primary-soft font-semibold text-primary-soft-foreground hover:bg-primary-soft hover:text-primary-soft-foreground"
      )}
      href={href}
      onClick={onNavigate}
    >
      <Icon aria-hidden="true" className="size-[18px]" />
      {item.label}
      {count ? (
        <span
          className="ml-auto grid h-5 min-w-5 place-items-center rounded-full bg-bad px-1.5 text-[11px] font-semibold text-on-bad tabular-nums"
        >
          <span aria-hidden="true">{count}</span>
          <span className="sr-only">{count} payments to verify</span>
        </span>
      ) : null}
    </Link>
  )
}

function LiveCard(): React.JSX.Element | null {
  const { venue } = useSelectedVenue()
  if (!venue || venue.status === "PENDING") return null
  return (
    <div className="flex items-start gap-2.5 rounded-[10px] border border-border bg-surface-2 p-3 text-[12.5px]">
      <span
        aria-hidden="true"
        className="mt-[5px] size-2 shrink-0 rounded-full bg-ok shadow-[0_0_0_4px_var(--ok-soft)]"
      />
      <div>
        <b className="block font-semibold">Venue is live</b>
        <Link
          className="inline-flex items-center gap-1 font-medium text-primary-soft-foreground"
          href={`/venues/${venue.slug}`}
        >
          View public page
          <ArrowUpRightIcon aria-hidden="true" className="size-[15px]" />
        </Link>
      </div>
    </div>
  )
}

/** Shared by the desktop sidebar and the mobile menu. */
function SidebarBody({ onNavigate }: { onNavigate?: () => void }): React.JSX.Element {
  const pathname = usePathname()
  const { venue, venues } = useSelectedVenue()
  const dashboard = useVenueDashboard(venue?.id)
  const toVerify = dashboard.data?.kpis.paymentsToVerify.count ?? 0
  const href = (path: string): string =>
    withVenueParam(path, venue?.id, venues.length)

  return (
    <div className="flex h-full flex-col gap-0.5">
      <BrandMark href={href("/venue-admin")} />
      <VenueSwitcher />
      <nav aria-label="Venue workspace" className="flex flex-col gap-0.5">
        {NAV_GROUPS.map((group) => (
          <div className="flex flex-col gap-0.5" key={group.heading}>
            <div className="px-2.5 pt-4 pb-1.5 text-[11px] font-semibold tracking-[0.08em] text-subtle uppercase">
              {group.heading}
            </div>
            {group.items.map((item) => (
              <NavLink
                active={isActivePath(item, pathname)}
                count={item.path === PAYMENTS_PATH ? toVerify : undefined}
                href={href(item.path)}
                item={item}
                key={item.path}
                onNavigate={onNavigate}
              />
            ))}
          </div>
        ))}
      </nav>
      <div className="min-h-6 flex-1" />
      <NavLink
        active={isActivePath(SETTINGS_ITEM, pathname)}
        href={href(SETTINGS_ITEM.path)}
        item={SETTINGS_ITEM}
        onNavigate={onNavigate}
      />
      <div
        className={cn(NAV_CLASS, "cursor-not-allowed hover:bg-transparent hover:text-muted-foreground")}
      >
        <CircleHelpIcon aria-hidden="true" className="size-[18px]" />
        <span className="sr-only">Help center, coming soon</span>
        <span aria-hidden="true">Help center</span>
        <ComingSoonBadge className="ml-auto" />
      </div>
      <LiveCard />
    </div>
  )
}

export { SidebarBody }
