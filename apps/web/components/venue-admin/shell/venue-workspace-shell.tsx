"use client"

import { useEffect, useState } from "react"

import { cn } from "@workspace/ui/lib/utils"

import { SidebarBody } from "@/components/venue-admin/shell/venue-sidebar"
import { VenueTopbar } from "@/components/venue-admin/shell/venue-topbar"

/**
 * Sidebar (248px) + top bar (60px) + page container (max 1400px, 28px padding).
 * The sidebar is open by default on desktop and closed on phones; the top-bar
 * toggle collapses or reveals it.
 */
function VenueWorkspaceShell({
  children,
}: {
  children: React.ReactNode
}): React.JSX.Element {
  // Separate state per breakpoint so phones start closed without an effect.
  const [desktopOpen, setDesktopOpen] = useState(true)
  const [phoneOpen, setPhoneOpen] = useState(false)
  const isPhone = (): boolean => window.matchMedia("(max-width: 767px)").matches

  // Phone drawer: Escape closes it and the page behind it stops scrolling.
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
    if (isPhone()) setPhoneOpen((v) => !v)
    else setDesktopOpen((v) => !v)
  }
  const closeOnPhone = (): void => {
    if (isPhone()) setPhoneOpen(false)
  }

  return (
    <div className="site-theme font-workspace flex min-h-svh flex-wrap content-start items-stretch bg-tray! text-sm leading-[1.45] text-foreground antialiased">
      <a
        className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50 focus:rounded-full focus:bg-ball focus:px-4 focus:py-2 focus:text-ball-foreground"
        href="#workspace-main"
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
        aria-label="Venue workspace"
        className={cn(
          "w-full shrink-0 flex-col border-r border-border bg-card px-3 py-4 md:sticky md:top-0 md:h-svh md:w-[248px] md:overflow-y-auto",
          phoneOpen
            ? "flex max-md:fixed max-md:inset-y-0 max-md:left-0 max-md:z-40 max-md:w-[280px] max-md:max-w-[85vw] max-md:overflow-y-auto max-md:shadow-xl"
            : "max-md:hidden",
          desktopOpen ? "md:flex" : "md:hidden"
        )}
        id="workspace-sidebar"
      >
        <SidebarBody onNavigate={closeOnPhone} />
      </aside>
      <div className="flex min-w-0 flex-[999_1_560px] flex-col">
        <VenueTopbar
          menuOpen={desktopOpen || phoneOpen}
          onToggleMenu={toggle}
        />
        <main
          className="mx-auto flex w-full max-w-[1400px] flex-col gap-5 px-4 py-5 md:p-7"
          id="workspace-main"
        >
          {children}
        </main>
      </div>
    </div>
  )
}

export { VenueWorkspaceShell }
