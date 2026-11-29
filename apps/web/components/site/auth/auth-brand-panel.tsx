import { RiCheckLine } from "@remixicon/react"
import Link from "next/link"

import { RallyHubLogo } from "@/components/site/shell/logo"

/** The blue brand panel on the sign-in board. Hidden below 860px, where the compact header takes over. */
function AuthBrandPanel() {
  return (
    <aside className="relative m-4 hidden min-h-[900px] flex-[1_1_560px] flex-col justify-between overflow-hidden rounded-[32px] bg-hero p-12 text-hero-foreground min-[860px]:flex">
      <svg
        aria-hidden="true"
        className="absolute -right-[260px] -bottom-[220px] text-hero-foreground opacity-[0.14]"
        height="700"
        viewBox="0 0 700 700"
        width="700"
      >
        <rect
          fill="none"
          height="600"
          stroke="currentColor"
          strokeWidth="4"
          width="600"
          x="50"
          y="50"
        />
        <line
          stroke="currentColor"
          strokeWidth="4"
          x1="50"
          x2="650"
          y1="350"
          y2="350"
        />
        <line
          stroke="currentColor"
          strokeWidth="3"
          x1="50"
          x2="650"
          y1="240"
          y2="240"
        />
        <line
          stroke="currentColor"
          strokeWidth="3"
          x1="50"
          x2="650"
          y1="460"
          y2="460"
        />
        <line
          stroke="currentColor"
          strokeWidth="3"
          x1="350"
          x2="350"
          y1="50"
          y2="240"
        />
      </svg>

      <Link
        className="relative w-fit rounded-md outline-none focus-visible:ring-3 focus-visible:ring-hero-foreground/60"
        href="/"
      >
        <RallyHubLogo />
      </Link>

      <div className="relative flex flex-col gap-7">
        <h2 className="max-w-[480px] font-heading text-[60px] leading-[0.98] font-semibold tracking-[-1px]">
          Your court is <span className="text-ball">waiting.</span>
        </h2>
        <div className="flex max-w-[380px] flex-col gap-3">
          <div className="flex -rotate-2 items-center gap-3 rounded-[20px] bg-card px-4 py-3.5 text-card-foreground shadow-[0_16px_32px] shadow-ink/20">
            <span className="flex size-10 items-center justify-center rounded-full bg-success text-hero-foreground">
              <RiCheckLine aria-hidden="true" className="size-[18px]" />
            </span>
            <span className="flex flex-col">
              <span className="text-[15px] font-semibold">Find a court</span>
              <span className="text-[13px] text-muted-foreground">
                Compare venues and check live availability.
              </span>
            </span>
          </div>
          <div className="ml-10 flex rotate-[1.5deg] items-center justify-between rounded-[20px] bg-ball px-4 py-3.5 text-ball-foreground">
            <span className="text-[15px] font-semibold">
              Pick your slots, pay, and the venue confirms.
            </span>
          </div>
        </div>
      </div>

      <span className="relative text-sm text-hero-muted">
        Pickleball courts and Open Play across Cebu.
      </span>
    </aside>
  )
}

export { AuthBrandPanel }
