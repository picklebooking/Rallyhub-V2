"use client"

import { useState } from "react"
import { RiCloseLine, RiMenuLine } from "@remixicon/react"

import { Button } from "@workspace/ui/components/button"

import {
  BrandMark,
  SidebarBody,
} from "@/components/venue-admin/shell/venue-sidebar"

function VenueWorkspaceShell({ children }: { children: React.ReactNode }) {
  const [menuOpen, setMenuOpen] = useState(false)

  return (
    <div className="site-theme flex min-h-svh flex-col bg-surface-soft font-workspace text-foreground md:flex-row">
      <a
        className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50 focus:rounded-full focus:bg-ball focus:px-4 focus:py-2 focus:text-ball-foreground"
        href="#workspace-main"
      >
        Skip to content
      </a>

      <div className="bg-ink-band md:hidden">
        <div className="flex min-h-16 items-center justify-between px-4">
          <BrandMark />
          <Button
            aria-controls="workspace-menu"
            aria-expanded={menuOpen}
            aria-label={menuOpen ? "Close menu" : "Open menu"}
            className="min-h-11 min-w-11 text-hero-foreground hover:bg-hero-foreground/10 hover:text-hero-foreground"
            onClick={() => setMenuOpen((open) => !open)}
            size="icon"
            type="button"
            variant="ghost"
          >
            {menuOpen ? <RiCloseLine /> : <RiMenuLine />}
          </Button>
        </div>
        {menuOpen ? (
          <div className="px-4 pb-5" id="workspace-menu">
            <SidebarBody onNavigate={() => setMenuOpen(false)} />
          </div>
        ) : null}
      </div>

      <aside className="sticky top-0 hidden h-svh w-64 shrink-0 overflow-y-auto bg-ink-band p-4 md:block">
        <SidebarBody />
      </aside>

      <main className="min-w-0 flex-1" id="workspace-main">
        {children}
      </main>
    </div>
  )
}

export { VenueWorkspaceShell }
