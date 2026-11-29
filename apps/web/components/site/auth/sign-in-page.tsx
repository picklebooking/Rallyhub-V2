import { RiArrowLeftSLine } from "@remixicon/react"
import Link from "next/link"

import { AuthForm } from "@/components/auth/auth-form"
import { AuthBrandPanel } from "@/components/site/auth/auth-brand-panel"

const FOCUS = "outline-none focus-visible:ring-3 focus-visible:ring-ring/50"

function SignInPage({ returnTo }: { returnTo?: string | null }) {
  return (
    <div className="flex min-h-svh flex-col bg-hero text-foreground min-[860px]:flex-row min-[860px]:bg-background">
      <AuthBrandPanel />

      {/* Phone: compact blue header */}
      <header className="relative flex flex-col gap-7 overflow-hidden px-5 pt-5 pb-9 text-hero-foreground min-[860px]:hidden">
        <svg
          aria-hidden="true"
          className="absolute top-10 -right-11"
          height="170"
          viewBox="0 0 200 200"
          width="170"
        >
          <circle
            className="fill-ball stroke-ball-foreground"
            cx="100"
            cy="100"
            r="92"
            strokeWidth="4"
          />
          <g className="fill-ball-foreground">
            <circle cx="70" cy="62" r="9" />
            <circle cx="112" cy="50" r="9" />
            <circle cx="140" cy="92" r="9" />
            <circle cx="96" cy="98" r="9" />
            <circle cx="56" cy="108" r="8" />
            <circle cx="120" cy="140" r="8" />
          </g>
        </svg>
        <div className="relative flex items-center justify-between">
          <Link
            aria-label="Back to RallyHub"
            className={`flex size-11 items-center justify-center rounded-xl bg-hero-foreground/15 ${FOCUS}`}
            href="/"
          >
            <RiArrowLeftSLine aria-hidden="true" className="size-6" />
          </Link>
          <span className="font-heading text-xl font-extrabold">RallyHub</span>
          <span className="w-11" />
        </div>
        <h1 className="relative max-w-[260px] font-heading text-[44px] leading-[0.98] font-extrabold tracking-[-1.5px]">
          Welcome <span className="text-ball">back.</span>
        </h1>
      </header>

      <main className="flex flex-1 flex-col rounded-t-[28px] bg-background px-5 pt-7 pb-8 min-[860px]:flex-[1_1_480px] min-[860px]:items-center min-[860px]:justify-center min-[860px]:rounded-none min-[860px]:px-6 min-[860px]:py-12">
        <div className="flex w-full max-w-[420px] flex-1 flex-col gap-[18px] min-[860px]:flex-none min-[860px]:gap-6">
          <div className="hidden flex-col gap-2 min-[860px]:flex">
            <h1 className="font-heading text-[40px] font-extrabold tracking-[-1px]">
              Welcome back
            </h1>
            <p className="text-base text-muted-foreground">
              Sign in to book courts and manage your games.
            </p>
          </div>
          <p className="text-[15px] text-muted-foreground min-[860px]:hidden">
            Sign in to book courts and manage your games.
          </p>
          <AuthForm mode="sign-in" returnTo={returnTo} />
          <p className="mt-auto pt-3 text-center text-[15px] text-muted-foreground min-[860px]:mt-0 min-[860px]:pt-0">
            <span className="min-[860px]:hidden">New here?</span>
            <span className="max-[859px]:hidden">New to RallyHub?</span>{" "}
            <Link
              className={`rounded-sm font-bold text-primary ${FOCUS}`}
              href={
                returnTo
                  ? `/sign-up?returnTo=${encodeURIComponent(returnTo)}`
                  : "/sign-up"
              }
            >
              Create an account
            </Link>
          </p>
        </div>
      </main>
    </div>
  )
}

export { SignInPage }
