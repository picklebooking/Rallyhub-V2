"use client"

import { useRef, useState } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { ArrowRightIcon, MenuIcon } from "lucide-react"

import { Button } from "@workspace/ui/components/button"
import { Sheet, SheetContent, SheetDescription, SheetTitle, SheetTrigger } from "@workspace/ui/components/sheet"
import { cn } from "@workspace/ui/lib/utils"

import { AccountMenu } from "@/components/auth/account-menu"
import { authClient } from "@/lib/auth/auth-client"

import { RallyHubLogo } from "./logo"
import { PillLink } from "./pill-link"
import { ThemeToggle } from "./theme-toggle"

const NAV_LINKS = [
  { label: "Home", href: "/" },
  { label: "Courts", href: "/venues" },
  { label: "Open Play", href: "/open-play" },
  { label: "For facilities", href: "/sign-up" },
]

const COMPACT_LINKS = [
  { id: "courts", label: "Courts", href: "/venues" },
  { id: "open-play", label: "Open Play", href: "/open-play" },
  { id: "facilities", label: "For facilities", href: "/sign-up" },
] as const

type SiteHeaderProps = {
  /** Compact variant only: which nav item is the current page. */
  active?: (typeof COMPACT_LINKS)[number]["id"]
  variant?: "default" | "compact"
  announcement?: { text: string; shortText?: string; href: string }
}

function SiteHeader({ variant = "default", announcement, active }: SiteHeaderProps) {
  const { data: session, isPending } = authClient.useSession()
  const pathname = usePathname()
  const [open, setOpen] = useState(false)
  const user = session?.user
  const navRef = useRef<HTMLElement>(null)
  const [pill, setPill] = useState<{ x: number; w: number } | null>(null)

  function movePill(event: { currentTarget: HTMLElement }) {
    const el = event.currentTarget
    setPill({ x: el.offsetLeft, w: el.offsetWidth })
  }

  if (variant === "compact") {
    return (
      <div className="site-theme bg-background text-foreground border-border border-b font-sans">
        <header className="mx-auto flex h-[72px] max-w-[1280px] items-center justify-between gap-4 px-4 md:px-8">
          <Link aria-label="RallyHub home" className="rounded-md outline-none focus-visible:ring-3 focus-visible:ring-ring/50" href="/">
            <RallyHubLogo />
          </Link>
          <nav aria-label="Main" className="hidden gap-1.5 text-[15px] font-semibold md:flex">
            {COMPACT_LINKS.map((link) => (
              <Link
                aria-current={link.id === active ? "page" : undefined}
                className={cn(
                  "hover:bg-muted rounded-full px-3.5 py-3 outline-none transition-colors focus-visible:ring-3 focus-visible:ring-ring/50",
                  link.id === active && "text-primary",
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
                <Link
                  aria-current={pathname === "/bookings" ? "page" : undefined}
                  className={cn(
                    "hidden min-h-11 items-center rounded-full px-3 text-sm font-semibold outline-none transition-colors hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 sm:inline-flex",
                    pathname === "/bookings" && "text-primary",
                  )}
                  href="/bookings"
                >
                  My bookings
                </Link>
                <AccountMenu contentClassName="site-theme font-sans" email={user.email} imageUrl={user.image} name={user.name} />
              </div>
            ) : (
              <Link
                className="hover:bg-muted rounded-full px-4 py-3 text-[15px] font-semibold outline-none transition-colors focus-visible:ring-3 focus-visible:ring-ring/50"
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

  return (
    <div className="site-theme bg-background text-foreground font-sans">
      {announcement ? (
        <Link
          className="bg-ball text-ball-foreground flex items-center justify-center gap-1.5 px-4 py-2.5 text-center text-[13px] font-semibold outline-none focus-visible:underline md:text-sm"
          href={announcement.href}
        >
          {announcement.shortText ? <><span className="md:hidden">{announcement.shortText}</span><span className="hidden md:inline">{announcement.text}</span></> : announcement.text}
          <ArrowRightIcon aria-hidden="true" className="size-4 shrink-0" />
        </Link>
      ) : null}
      <header
        className={cn(
          "bg-background sticky top-0 z-30 border-b border-border md:static md:border-b-0",
          "mx-auto flex max-w-[1280px] items-center justify-between gap-4 px-4 md:px-8",
          "h-16 md:h-[76px]",
        )}
      >
        <Link aria-label="RallyHub home" className="rounded-md outline-none focus-visible:ring-3 focus-visible:ring-ring/50" href="/">
          <RallyHubLogo />
        </Link>

        <nav
          aria-label="Main"
          className="relative hidden gap-1.5 text-[15px] font-semibold md:flex"
          onMouseLeave={() => setPill(null)}
          ref={navRef}
        >
          <span
            aria-hidden="true"
            className="bg-muted pointer-events-none absolute top-0 left-0 h-full rounded-full transition-[transform,width,opacity] duration-300 ease-out motion-reduce:transition-none"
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
              <Link
                aria-current={pathname === "/bookings" ? "page" : undefined}
                className={cn(
                  "hidden min-h-11 items-center rounded-full px-3 text-sm font-semibold outline-none transition-colors hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 md:inline-flex",
                  pathname === "/bookings" && "text-primary",
                )}
                href="/bookings"
              >
                My bookings
              </Link>
              <AccountMenu contentClassName="site-theme font-sans" email={user.email} imageUrl={user.image} name={user.name} />
            </>
          ) : (
            <Link
              className="hover:bg-muted rounded-full px-2.5 py-3 text-sm font-bold outline-none transition-colors focus-visible:ring-3 focus-visible:ring-ring/50 md:px-4 md:text-[15px] md:font-semibold"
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
              <Button aria-label="Open menu" className="size-11 rounded-xl md:hidden" size="icon" variant="outline">
                <MenuIcon className="size-5" />
              </Button>
            </SheetTrigger>
            <SheetContent className="site-theme font-sans" side="right">
              <SheetTitle className="sr-only">Menu</SheetTitle>
              <SheetDescription className="sr-only">Site navigation</SheetDescription>
              <nav aria-label="Mobile" className="flex flex-col gap-1 p-4 pt-12 text-lg font-semibold">
                {NAV_LINKS.map((link) => (
                  <Link
                    className="hover:bg-muted flex min-h-11 items-center rounded-xl px-3 outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
                    href={link.href}
                    key={link.label}
                    onClick={() => setOpen(false)}
                  >
                    {link.label}
                  </Link>
                ))}
                {user ? (
                  <Link
                    aria-current={pathname === "/bookings" ? "page" : undefined}
                    className={cn(
                      "flex min-h-11 items-center rounded-xl px-3 outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
                      pathname === "/bookings" && "bg-muted text-primary",
                    )}
                    href="/bookings"
                    onClick={() => setOpen(false)}
                  >
                    My bookings
                  </Link>
                ) : null}
                <div className="mt-2 flex items-center gap-3 px-3 text-base">
                  <ThemeToggle />
                  <span className="text-muted-foreground">Theme</span>
                </div>
                {user ? null : (
                  <Link
                    className="hover:bg-muted flex min-h-11 items-center rounded-xl px-3 outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
                    href="/sign-in"
                    onClick={() => setOpen(false)}
                  >
                    Sign in
                  </Link>
                )}
                <PillLink className="mt-3" href="/venues" onClick={() => setOpen(false)} size="lg" tone="ink">
                  Book a court
                </PillLink>
              </nav>
            </SheetContent>
          </Sheet>
        </div>
      </header>
    </div>
  )
}

export { SiteHeader }
