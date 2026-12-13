"use client"

import { useEffect, useState, useSyncExternalStore } from "react"
import type { CurrentUserResponse } from "@workspace/shared"

import { cn } from "@workspace/ui/lib/utils"

import { PlatformSidebar } from "@/components/platform/platform-sidebar"
import { PlatformTopbar } from "@/components/platform/platform-topbar"

const PHONE_QUERY = "(max-width: 767px)"

function subscribeToPhone(onChange: () => void): () => void {
  const media = window.matchMedia(PHONE_QUERY)
  media.addEventListener("change", onChange)
  return () => media.removeEventListener("change", onChange)
}

/** Same frame as the venue workspace: 248px sidebar, drawer on phones, top bar. */
function PlatformShell({
  user,
  children,
}: {
  user: CurrentUserResponse
  children: React.ReactNode
}): React.JSX.Element {
  const [desktopOpen, setDesktopOpen] = useState(true)
  const [phoneOpen, setPhoneOpen] = useState(false)
  const phone = useSyncExternalStore(
    subscribeToPhone,
    () => window.matchMedia(PHONE_QUERY).matches,
    () => false
  )

  // Leaving phone width closes the drawer, which also releases the scroll lock.
  useEffect(
    () =>
      subscribeToPhone(() => {
        if (!window.matchMedia(PHONE_QUERY).matches) setPhoneOpen(false)
      }),
    []
  )

  useEffect(() => {
    if (!phoneOpen) return
    const onKey = (e: KeyboardEvent): void => {
      if (e.key === "Escape") setPhoneOpen(false)
    }
    document.addEventListener("keydown", onKey)
    const prev = document.body.style.overflow
    document.body.style.overflow = "hidden"
    return () => {
      document.removeEventListener("keydown", onKey)
      document.body.style.overflow = prev
    }
  }, [phoneOpen])

  const toggle = (): void => {
    if (phone) setPhoneOpen((v) => !v)
    else setDesktopOpen((v) => !v)
  }

  return (
    <div className="site-theme font-workspace flex min-h-svh flex-wrap content-start items-stretch bg-tray! text-sm leading-[1.45] text-foreground antialiased">
      <a
        className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50 focus:rounded-full focus:bg-ball focus:px-4 focus:py-2 focus:text-ball-foreground"
        href="#platform-main"
      >
        Skip to content
      </a>
      {phoneOpen ? (
        <button
          aria-label="Close menu"
          className="fixed inset-0 z-30 bg-foreground/40 md:hidden"
          onClick={() => setPhoneOpen(false)}
          type="button"
        />
      ) : null}
      <aside
        aria-label="Platform admin"
        className={cn(
          "w-full shrink-0 flex-col border-r border-border bg-card px-3 py-4 md:sticky md:top-0 md:h-svh md:w-[248px] md:overflow-y-auto",
          phoneOpen
            ? "flex max-md:fixed max-md:inset-y-0 max-md:left-0 max-md:z-40 max-md:w-[280px] max-md:max-w-[85vw] max-md:overflow-y-auto max-md:shadow-xl"
            : "max-md:hidden",
          desktopOpen ? "md:flex" : "md:hidden"
        )}
        id="platform-sidebar"
      >
        <PlatformSidebar />
      </aside>
      <div className="flex min-w-0 flex-[999_1_560px] flex-col">
        <PlatformTopbar
          menuOpen={phone ? phoneOpen : desktopOpen}
          onToggleMenu={toggle}
          user={user}
        />
        <main
          className="mx-auto flex w-full max-w-[1400px] flex-col gap-5 px-4 py-5 md:p-7"
          id="platform-main"
        >
          {children}
        </main>
      </div>
    </div>
  )
}

export { PlatformShell }
