"use client"

import { usePathname } from "next/navigation"
import {
  BellIcon,
  ChevronRightIcon,
  PanelLeftIcon,
  SearchIcon,
} from "lucide-react"

import { AccountMenu } from "@/components/auth/account-menu"
import { useDashboardUser } from "@/components/dashboard/dashboard-user-provider"
import { pageLabelFor } from "@/components/venue-admin/shell/nav-config"
import { useSelectedVenue } from "@/components/venue-admin/shell/use-selected-venue"
import { ComingSoon } from "@/components/venue-admin/ui"
import { withVenueParam } from "@/lib/venue-admin/selected-venue"

const ICON_BUTTON =
  "relative grid size-9 shrink-0 place-items-center rounded-lg border border-border bg-card text-muted-foreground outline-none focus-visible:ring-3 focus-visible:ring-ring/40"

type VenueTopbarProps = {
  menuOpen: boolean
  onToggleMenu: () => void
}

function VenueTopbar({
  menuOpen,
  onToggleMenu,
}: VenueTopbarProps): React.JSX.Element {
  const pathname = usePathname()
  const user = useDashboardUser()
  const { venue, venues } = useSelectedVenue()

  return (
    <header className="flex min-h-[60px] items-center gap-3.5 border-b border-border bg-card px-4 md:px-7">
      <button
        aria-controls="workspace-sidebar"
        aria-expanded={menuOpen}
        aria-label={menuOpen ? "Collapse sidebar" : "Expand sidebar"}
        className={`${ICON_BUTTON} cursor-pointer hover:text-foreground`}
        onClick={onToggleMenu}
        type="button"
      >
        <PanelLeftIcon aria-hidden="true" className="size-[18px]" />
      </button>
      <nav
        aria-label="Breadcrumb"
        className="flex min-w-0 items-center gap-2 text-[13px] whitespace-nowrap text-muted-foreground"
      >
        <span className="hidden truncate sm:inline">
          {venue?.name ?? "Venue"}
        </span>
        <ChevronRightIcon
          aria-hidden="true"
          className="hidden size-[15px] text-subtle sm:block"
        />
        <b aria-current="page" className="font-semibold text-foreground">
          {pageLabelFor(pathname)}
        </b>
      </nav>
      <ComingSoon className="ml-auto hidden w-80 max-w-[40%] md:flex">
        <div className="flex h-9 w-full items-center gap-2 rounded-lg border border-border bg-surface-2 px-2.5 text-[13px] text-subtle">
          <SearchIcon aria-hidden="true" className="size-[15px]" />
          <input
            aria-label="Search (coming soon)"
            className="min-w-0 flex-1 bg-transparent outline-none placeholder:text-subtle"
            disabled
            placeholder="Search bookings, players, courts"
          />
        </div>
      </ComingSoon>
      <ComingSoon className="max-md:ml-auto">
        <button
          aria-label="Notifications (coming soon)"
          className={ICON_BUTTON}
          disabled
          type="button"
        >
          <BellIcon aria-hidden="true" className="size-[18px]" />
        </button>
      </ComingSoon>
      <div className="flex items-center gap-2.5 border-l border-border pl-3.5 leading-[1.2]">
        <AccountMenu
          contentClassName="site-theme font-workspace"
          email={user.email}
          imageUrl={user.imageUrl}
          name={user.name}
          settingsHref={withVenueParam("/settings", venue?.id, venues.length)}
        />
        <div className="hidden max-w-40 min-w-0 sm:block">
          <b className="block truncate text-[13px] font-semibold">
            {user.name}
          </b>
          <span className="block truncate text-xs text-muted-foreground">
            {venue ? "Venue team" : ""}
          </span>
        </div>
      </div>
    </header>
  )
}

export { VenueTopbar }
