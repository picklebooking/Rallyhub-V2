"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import {
  ActivityIcon,
  Building2Icon,
  FlagIcon,
  InboxIcon,
  MailIcon,
  ShieldCheckIcon,
} from "lucide-react"

import { cn } from "@workspace/ui/lib/utils"

import { RallyHubLogo } from "@/components/site/shell/logo"
import { ComingSoon, IconTile } from "@/components/venue-admin/ui"
import { useManagedVenues } from "@/hooks/venue-admin/use-venue-admin"

const NAV_CLASS =
  "flex h-[38px] shrink-0 items-center gap-[11px] rounded-lg px-2.5 font-medium whitespace-nowrap text-muted-foreground outline-none transition-colors hover:bg-tray hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/40"

const PAGES = [
  { label: "Owner invites", href: "/platform", icon: MailIcon },
  { label: "Venue requests", href: "/platform/requests", icon: InboxIcon },
  { label: "Reported reviews", href: "/platform/reviews", icon: FlagIcon },
]

const UPCOMING = [
  { label: "Businesses", icon: Building2Icon },
  { label: "Activity log", icon: ActivityIcon },
]

function PlatformSidebar(): React.JSX.Element {
  const managed = useManagedVenues()
  const pathname = usePathname()

  return (
    <div className="flex min-h-full flex-col gap-0.5 [&>*]:shrink-0">
      <Link
        aria-label="RallyHub home"
        className="flex items-center rounded-lg px-2 pb-4 outline-none focus-visible:ring-3 focus-visible:ring-ring/40"
        href="/"
      >
        <RallyHubLogo
          className="gap-[9px] text-[20px] font-bold tracking-[-0.02em] md:gap-[9px] md:text-[20px]"
          size={22}
        />
      </Link>
      <div className="flex items-center gap-2.5 rounded-[10px] border border-border bg-surface-2 p-2.5">
        <IconTile>
          <ShieldCheckIcon aria-hidden="true" className="size-[18px]" />
        </IconTile>
        <div className="min-w-0">
          <b className="block text-[13px] font-semibold">Platform admin</b>
          <span className="block text-xs text-muted-foreground">
            All businesses
          </span>
        </div>
      </div>
      <nav aria-label="Platform" className="flex flex-col gap-0.5">
        <div className="px-2.5 pt-4 pb-1.5 text-[11px] font-semibold tracking-[0.08em] text-subtle uppercase">
          Manage
        </div>
        {PAGES.map(({ label, href, icon: Icon }) => {
          const current = pathname === href
          return (
            <Link
              aria-current={current ? "page" : undefined}
              className={cn(
                NAV_CLASS,
                current &&
                  "bg-primary-soft font-semibold text-primary-soft-foreground hover:bg-primary-soft hover:text-primary-soft-foreground"
              )}
              href={href}
              key={href}
            >
              <Icon aria-hidden="true" className="size-[18px]" />
              {label}
            </Link>
          )
        })}
        {UPCOMING.map(({ label, icon: Icon }) => (
          <ComingSoon block key={label} side="right">
            <div
              className={cn(
                NAV_CLASS,
                "w-full hover:bg-transparent hover:text-muted-foreground"
              )}
            >
              <Icon aria-hidden="true" className="size-[18px]" />
              {label}
            </div>
          </ComingSoon>
        ))}
      </nav>
      <div className="min-h-6 flex-1" />
      {managed.data?.venues.length ? (
        <>
          <div className="mb-1.5 h-px bg-border" role="presentation" />
          <Link className={NAV_CLASS} href="/venue-admin">
            <Building2Icon aria-hidden="true" className="size-[18px]" />
            Venue workspace
          </Link>
        </>
      ) : null}
    </div>
  )
}

export { PlatformSidebar }
