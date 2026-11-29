import Link from "next/link"
import type { ReactNode } from "react"

import { AuthBrandPanel } from "@/components/site/auth/auth-brand-panel"
import { RallyHubLogo } from "@/components/site/shell/logo"

const FOCUS = "outline-none focus-visible:ring-3 focus-visible:ring-ring/50"

/**
 * Shell for one-message auth screens (verified, auth error). Same split as
 * sign-in: blue brand panel from 860px, a compact blue header below it.
 */
function AuthStatusPage({
  title,
  description,
  icon,
  children,
}: {
  title: string
  description: string
  icon: ReactNode
  children: ReactNode
}) {
  return (
    <div className="flex min-h-svh flex-col bg-hero text-foreground min-[860px]:flex-row min-[860px]:bg-background">
      <AuthBrandPanel />

      <header className="flex items-center px-5 pt-5 pb-8 text-hero-foreground min-[860px]:hidden">
        <Link
          className={`rounded-md ${FOCUS} focus-visible:ring-hero-foreground/60`}
          href="/"
        >
          <RallyHubLogo />
        </Link>
      </header>

      <main className="flex flex-1 flex-col rounded-t-[28px] bg-background px-5 pt-9 pb-8 min-[860px]:flex-[1_1_480px] min-[860px]:items-center min-[860px]:justify-center min-[860px]:rounded-none min-[860px]:px-6 min-[860px]:py-12">
        <div className="flex w-full max-w-[420px] flex-col gap-6">
          <span
            aria-hidden="true"
            className="flex size-14 items-center justify-center rounded-full bg-muted text-foreground"
          >
            {icon}
          </span>
          <div className="flex flex-col gap-3">
            <h1 className="font-heading text-[32px] leading-[1.05] font-extrabold tracking-[-1px] text-balance min-[860px]:text-[40px]">
              {title}
            </h1>
            <p className="text-base leading-relaxed text-muted-foreground">
              {description}
            </p>
          </div>
          <div className="flex flex-col gap-3">{children}</div>
        </div>
      </main>
    </div>
  )
}

export { AuthStatusPage, FOCUS as AUTH_STATUS_FOCUS }
