import Link from "next/link"
import type { ReactNode } from "react"

import { AUTH_STATUS_FOCUS } from "@/components/site/auth/auth-status-page"
import { RallyHubLogo } from "@/components/site/shell/logo"

/**
 * Single centered column for the signed-in setup flow. The invite, sign-in and
 * error states keep the split AuthStatusPage; the stepper needs the width.
 */
function OnboardShell({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-svh bg-background px-4 pt-7 pb-14 text-foreground">
      <div className="mx-auto grid w-full max-w-[660px] gap-7 lg:max-w-[1160px]">
        <header className="flex items-center justify-between gap-3">
          <Link className={`rounded-md ${AUTH_STATUS_FOCUS}`} href="/">
            <RallyHubLogo />
          </Link>
          <span className="rounded-full bg-muted px-3 py-1 text-[12.5px] font-semibold text-muted-foreground max-[460px]:hidden">
            Venue owner setup
          </span>
        </header>
        {children}
      </div>
    </div>
  )
}

export { OnboardShell }
