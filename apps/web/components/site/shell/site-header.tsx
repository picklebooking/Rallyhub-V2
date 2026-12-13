"use client"

import { useEffect, useRef, useState } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import {
  ArrowRightIcon,
  Building2Icon,
  CalendarCheckIcon,
  ChevronRightIcon,
  MapPinIcon,
  MenuIcon,
  UsersIcon,
  XIcon,
  type LucideIcon,
} from "lucide-react"

import { Button } from "@workspace/ui/components/button"
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetTitle,
  SheetTrigger,
} from "@workspace/ui/components/sheet"
import { cn } from "@workspace/ui/lib/utils"

import { AccountMenu } from "@/components/auth/account-menu"
import { authClient } from "@/lib/auth/auth-client"

import { RallyHubLogo } from "./logo"
import { PillLink } from "./pill-link"
import { ThemeSwitch, ThemeToggle, useAutoThemeSync } from "./theme-toggle"

const NAV_LINKS = [
  { label: "Home", href: "/" },
  { label: "Courts", href: "/venues" },
  { label: "Open Play", href: "/open-play" },
  { label: "For facilities", href: "/for-facilities" },
]

type MenuLink = {
  label: string
  description: string
  href: string
  icon: LucideIcon
  match: (pathname: string) => boolean
}

const MENU_LINKS: MenuLink[] = [
  {
    label: "Courts",
    description: "Find a venue and book a slot",
    href: "/venues",
    icon: MapPinIcon,
    match: (p) => p.startsWith("/venues"),
  },
  {
    label: "Open Play",
    description: "Find a game with a seat open",
    href: "/open-play",
    icon: UsersIcon,
    match: (p) => p.startsWith("/open-play"),
  },
  {
    label: "For facilities",
    description: "Run your venue on RallyHub",
    href: "/for-facilities",
    icon: Building2Icon,
    match: (p) => p === "/for-facilities",
  },
]

const BOOKINGS_LINK: MenuLink = {
  label: "My bookings",
  description: "Your courts and payment status",
  href: "/bookings",
  icon: CalendarCheckIcon,
  match: (p) => p.startsWith("/bookings"),
}

const COMPACT_LINKS = [
  { id: "courts", label: "Courts", href: "/venues" },
  { id: "open-play", label: "Open Play", href: "/open-play" },
  { id: "facilities", label: "For facilities", href: "/for-facilities" },
] as const

type SiteHeaderProps = {
  /** Compact variant only: which nav item is the current page. */
  active?: (typeof COMPACT_LINKS)[number]["id"]
  variant?: "default" | "compact"
  announcement?: {
    text: string
    shortText?: string
    href: string
    /** Extra messages to cycle through after the first (each may carry its own link). */
    more?: { text: string; shortText?: string; href?: string }[]
  }
}

function SiteHeader({
  variant = "default",
  announcement,
  active,
}: SiteHeaderProps) {
  useAutoThemeSync()
  const { data: session, isPending } = authClient.useSession()
  const pathname = usePathname()
  const [open, setOpen] = useState(false)
  const [announcementDismissed, setAnnouncementDismissed] = useState(false)
  const announcementMessages = announcement
    ? [
        announcement,
        ...(announcement.more ?? []).map((m) => ({
          ...m,
          href: m.href ?? announcement.href,
        })),
      ]
    : []
  const [announcementIndex, setAnnouncementIndex] = useState(0)
  const cycling = announcementMessages.length > 1 && !announcementDismissed
  const [announcementPaused, setAnnouncementPaused] = useState(false)

  useEffect(() => {
    if (!cycling || announcementPaused) return
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return
    const id = window.setInterval(
      () => setAnnouncementIndex((i) => (i + 1) % announcementMessages.length),
      4500
    )
    return () => window.clearInterval(id)
  }, [cycling, announcementPaused, announcementMessages.length])
  const currentAnnouncement =
    announcementMessages[
      announcementIndex % Math.max(announcementMessages.length, 1)
    ]
  const user = session?.user
  const navRef = useRef<HTMLElement>(null)
  const [pill, setPill] = useState<{ x: number; w: number } | null>(null)

  function movePill(event: { currentTarget: HTMLElement }) {
    const el = event.currentTarget
    setPill({ x: el.offsetLeft, w: el.offsetWidth })
  }

  if (variant === "compact") {
    return (
      <div className="site-theme border-b border-border bg-background font-sans text-foreground">
        <header className="mx-auto flex h-[72px] w-full max-w-[1280px] items-center justify-between gap-4 px-4 md:px-8">
          <Link
            aria-label="RallyHub home"
            className="rounded-md outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
            href="/"
          >
            <RallyHubLogo />
          </Link>
          <nav
            aria-label="Main"
            className="hidden gap-1.5 text-[15px] font-medium md:flex"
          >
            {COMPACT_LINKS.map((link) => (
              <Link
                aria-current={link.id === active ? "page" : undefined}
                className={cn(
                  "rounded-full px-3.5 py-3 transition-colors outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50",
                  link.id === active && "text-primary"
                )}
                href={link.href}
                key={link.label}
              >
                {link.label}
              </Link>
            ))}
          </nav>
          <div className="flex min-w-11 items-center justify-end">
            {isPending ? null : user ? (
              <div className="flex items-center gap-2">
                <AccountMenu
                  contentClassName="site-theme font-sans"
                  email={user.email}
                  imageUrl={user.image}
                  name={user.name}
                />
              </div>
            ) : (
              <Link
                className="rounded-full px-4 py-3 text-[15px] font-medium transition-colors outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50"
                href="/sign-in"
              >
                Sign in
              </Link>
            )}
          </div>
        </header>
      </div>
    )
  }

  // `contents` lets the sticky <header> stick for the whole page, not just its own wrapper.
  return (
    <div className="site-theme contents bg-background font-sans text-foreground">
      {announcement && currentAnnouncement && !announcementDismissed ? (
        <div
          className="flex items-center overflow-hidden bg-ball text-sm font-semibold text-ball-foreground"
          onBlur={() => setAnnouncementPaused(false)}
          onFocus={() => setAnnouncementPaused(true)}
          onMouseEnter={() => setAnnouncementPaused(true)}
          onMouseLeave={() => setAnnouncementPaused(false)}
        >
          <Link
            className="flex min-h-11 flex-1 items-center justify-center gap-1.5 py-2 pr-2 pl-11 text-center outline-none focus-visible:underline"
            href={currentAnnouncement.href}
          >
            <span
              className={cn(
                "flex items-center gap-1.5",
                announcementIndex > 0 && "rh-announce"
              )}
              key={announcementIndex}
            >
              {currentAnnouncement.shortText ? (
                <>
                  <span className="md:hidden">
                    {currentAnnouncement.shortText}
                  </span>
                  <span className="hidden md:inline">
                    {currentAnnouncement.text}
                  </span>
                </>
              ) : (
                currentAnnouncement.text
              )}
              <ArrowRightIcon aria-hidden="true" className="size-4 shrink-0" />
            </span>
          </Link>
          <button
            aria-label="Dismiss announcement"
            className="grid size-11 shrink-0 place-items-center outline-none hover:bg-ball-foreground/10 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:ring-inset"
            onClick={() => setAnnouncementDismissed(true)}
            type="button"
          >
            <XIcon aria-hidden="true" className="size-5" />
          </button>
        </div>
      ) : null}
      <header
        className={cn(
          "sticky top-0 z-30 border-b border-border bg-background md:static md:border-b-0",
          "mx-auto flex w-full max-w-[1280px] items-center justify-between gap-4 px-4 md:px-8",
          "h-16 md:h-[76px]"
        )}
      >
        <Link
          aria-label="RallyHub home"
          className="rounded-md outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
          href="/"
        >
          <RallyHubLogo />
        </Link>

        <nav
          aria-label="Main"
          className="relative hidden gap-1.5 text-[15px] font-medium md:flex"
          onMouseLeave={() => setPill(null)}
          ref={navRef}
        >
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-0 left-0 h-full rounded-full bg-muted transition-[transform,width,opacity] duration-300 ease-out motion-reduce:transition-none"
            style={{
              opacity: pill ? 1 : 0,
              transform: `translateX(${pill?.x ?? 0}px)`,
              width: pill?.w ?? 0,
            }}
          />
          {NAV_LINKS.map((link) => (
            <Link
              className="relative rounded-full px-3.5 py-3 outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
              href={link.href}
              key={link.label}
              onBlur={() => setPill(null)}
              onFocus={movePill}
              onMouseEnter={movePill}
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <ThemeToggle className="hidden md:flex" />
          {isPending ? null : user ? (
            <>
              <AccountMenu
                contentClassName="site-theme font-sans"
                email={user.email}
                imageUrl={user.image}
                name={user.name}
              />
            </>
          ) : (
            <Link
              className="rounded-full px-2.5 py-3 text-sm font-medium transition-colors outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 md:px-4 md:text-[15px] md:font-medium"
              href="/sign-in"
            >
              Sign in
            </Link>
          )}
          <PillLink className="hidden md:inline-flex" href="/venues" tone="ink">
            Book a court
          </PillLink>
          <Sheet onOpenChange={setOpen} open={open}>
            <SheetTrigger asChild>
              <Button
                aria-label="Open menu"
                className="size-11 rounded-xl md:hidden"
                size="icon"
                variant="outline"
              >
                <MenuIcon className="size-5" />
              </Button>
            </SheetTrigger>
            <SheetContent
              className="site-theme max-h-[92svh] gap-0 rounded-t-3xl p-0 font-sans data-[side=bottom]:border-t-0"
              showCloseButton={false}
              side="bottom"
            >
              <div className="flex-1 overflow-y-auto overscroll-contain px-5 pt-2.5 pb-4">
                <div
                  aria-hidden="true"
                  className="mx-auto h-1.5 w-11 rounded-full bg-border"
                />
                <div className="mt-2 flex items-center justify-between">
                  <SheetTitle className="font-sans text-lg font-semibold">
                    Menu
                  </SheetTitle>
                  <SheetClose asChild>
                    <Button
                      aria-label="Close menu"
                      className="size-11 rounded-xl"
                      size="icon"
                      variant="outline"
                    >
                      <XIcon className="size-5" />
                    </Button>
                  </SheetClose>
                </div>
                <SheetDescription className="sr-only">
                  Site navigation
                </SheetDescription>
                <nav aria-label="Mobile" className="mt-3 flex flex-col gap-0.5">
                  {(user ? [...MENU_LINKS, BOOKINGS_LINK] : MENU_LINKS).map(
                    (link) => {
                      const current = link.match(pathname)
                      return (
                        <Link
                          aria-current={current ? "page" : undefined}
                          className={cn(
                            "flex min-h-14 items-center gap-3.5 rounded-2xl px-3 transition-colors outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50",
                            current && "bg-muted"
                          )}
                          href={link.href}
                          key={link.label}
                          onClick={() => setOpen(false)}
                        >
                          <span
                            className={cn(
                              "grid size-10 shrink-0 place-items-center rounded-xl",
                              current
                                ? "bg-primary text-primary-foreground"
                                : "bg-blue-soft text-blue-soft-foreground"
                            )}
                          >
                            <link.icon aria-hidden="true" className="size-5" />
                          </span>
                          <span className="min-w-0 flex-1 text-[17px] leading-tight font-medium">
                            {link.label}
                            <span className="block text-sm font-normal text-muted-foreground">
                              {link.description}
                            </span>
                          </span>
                          <ChevronRightIcon
                            aria-hidden="true"
                            className="size-5 shrink-0 text-muted-foreground"
                          />
                        </Link>
                      )
                    }
                  )}
                </nav>
                <div className="mt-4 grid gap-2">
                  <span
                    className="text-sm font-medium text-muted-foreground"
                    id="site-menu-theme"
                  >
                    Theme
                  </span>
                  <ThemeSwitch labelledBy="site-menu-theme" />
                </div>
              </div>
              <div className="flex gap-3 border-t border-border bg-popover px-5 pt-3 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
                {user ? null : (
                  <PillLink
                    className="flex-1"
                    href="/sign-in"
                    onClick={() => setOpen(false)}
                    size="lg"
                    tone="outline"
                  >
                    Sign in
                  </PillLink>
                )}
                <PillLink
                  className="flex-1"
                  href="/venues"
                  onClick={() => setOpen(false)}
                  size="lg"
                  tone="ink"
                >
                  Book a court
                </PillLink>
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </header>
    </div>
  )
}

export { SiteHeader }
