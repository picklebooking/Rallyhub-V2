import {
  CalendarIcon,
  ClipboardListIcon,
  CreditCardIcon,
  LayoutDashboardIcon,
  LayoutGridIcon,
  SettingsIcon,
  TagIcon,
  UserPlusIcon,
  UsersIcon,
  type LucideIcon,
} from "lucide-react"

type NavItem = {
  label: string
  path: string
  icon: LucideIcon
  /** Match the path exactly instead of by prefix. */
  exact?: boolean
}

type NavGroup = { heading: string; items: NavItem[] }

const NAV_GROUPS: NavGroup[] = [
  {
    heading: "Operate",
    items: [
      { label: "Overview", path: "/venue-admin", icon: LayoutDashboardIcon, exact: true },
      { label: "Calendar", path: "/venue-admin/calendar", icon: CalendarIcon },
      { label: "Bookings", path: "/venue-admin/bookings", icon: ClipboardListIcon },
      { label: "Open Play", path: "/venue-admin/open-play", icon: UsersIcon },
    ],
  },
  {
    heading: "Manage",
    items: [
      { label: "Courts", path: "/venue-admin/courts", icon: LayoutGridIcon },
      { label: "Rates and hours", path: "/venue-admin/rates", icon: TagIcon },
      { label: "Team", path: "/venue-admin/team", icon: UserPlusIcon },
    ],
  },
  {
    heading: "Money",
    items: [
      { label: "Payments", path: "/venue-admin/payments", icon: CreditCardIcon },
    ],
  },
]

const SETTINGS_ITEM: NavItem = {
  label: "Settings",
  path: "/settings",
  icon: SettingsIcon,
}

const PAYMENTS_PATH = "/venue-admin/payments"

function isActivePath(item: NavItem, pathname: string): boolean {
  return item.exact ? pathname === item.path : pathname.startsWith(item.path)
}

/** Label for the breadcrumb: the nav item matching the current path. */
function pageLabelFor(pathname: string): string {
  if (pathname.startsWith("/venue-admin/payments/settings")) return "Payment settings"
  const items = [...NAV_GROUPS.flatMap((g) => g.items), SETTINGS_ITEM]
  return items.find((item) => isActivePath(item, pathname))?.label ?? ""
}

export { NAV_GROUPS, PAYMENTS_PATH, SETTINGS_ITEM, isActivePath, pageLabelFor }
export type { NavGroup, NavItem }
