"use client"

import { usePathname } from "next/navigation"
import { ChevronRightIcon, PanelLeftIcon } from "lucide-react"
import type { CurrentUserResponse } from "@workspace/shared"

import { AccountMenu } from "@/components/auth/account-menu"
import {
  ThemeToggle,
  useAutoThemeSync,
} from "@/components/site/shell/theme-toggle"

type PlatformTopbarProps = {
  menuOpen: boolean
  onToggleMenu: () => void
  user: CurrentUserResponse
}

function PlatformTopbar({
  menuOpen,
  onToggleMenu,
  user,
}: PlatformTopbarProps): React.JSX.Element {
  useAutoThemeSync()
  const pathname = usePathname()

  return (
    <header className="flex min-h-[60px] items-center gap-3.5 border-b border-border bg-card px-4 md:px-7">
      <button
        aria-controls="platform-sidebar"
        aria-expanded={menuOpen}
        aria-label={menuOpen ? "Collapse sidebar" : "Expand sidebar"}
        className="relative grid size-9 shrink-0 cursor-pointer place-items-center rounded-lg border border-border bg-card text-muted-foreground outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/40"
        onClick={onToggleMenu}
        type="button"
      >
        <PanelLeftIcon aria-hidden="true" className="size-[18px]" />
      </button>
      <nav
        aria-label="Breadcrumb"
        className="flex min-w-0 items-center gap-2 text-[13px] whitespace-nowrap text-muted-foreground"
      >
        <span className="hidden sm:inline">Platform</span>
        <ChevronRightIcon
          aria-hidden="true"
          className="hidden size-[15px] text-subtle sm:block"
        />
        <b aria-current="page" className="font-semibold text-foreground">
          {pathname === "/platform/requests"
            ? "Venue requests"
            : pathname === "/platform/reviews"
              ? "Reported reviews"
              : "Owner invites"}
        </b>
      </nav>
      <ThemeToggle className="ml-auto size-9 rounded-lg border border-border bg-card text-muted-foreground hover:bg-card hover:text-foreground focus-visible:ring-ring/40" />
      <div className="flex items-center gap-2.5 border-l border-border pl-3.5 leading-[1.2]">
        <AccountMenu
          contentClassName="site-theme font-workspace"
          email={user.email}
          imageUrl={user.imageUrl}
          name={user.name}
        />
        <div className="hidden max-w-40 min-w-0 sm:block">
          <b className="block truncate text-[13px] font-semibold">
            {user.name}
          </b>
          <span className="block truncate text-xs text-muted-foreground">
            Admin
          </span>
        </div>
      </div>
    </header>
  )
}

export { PlatformTopbar }
