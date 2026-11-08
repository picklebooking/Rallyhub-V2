import { RiCheckLine } from "@remixicon/react"
import Link from "next/link"

import { RallyHubLogo } from "@/components/site/shell/logo"

// placeholder copy: the two floating cards are illustrative, not live data.
const BOOKED_CARD = { title: "Court 2 booked for 7 PM", detail: "The Baseline Club · confirmed" }
const OPEN_PLAY_CARD = { title: "Open Play · Intermediate", detail: "Apex Racquet · 2 spots left" }

/** The blue brand panel on the sign-in board. Hidden below 860px, where the compact header takes over. */
function AuthBrandPanel() {
  return (
    <aside className="bg-hero text-hero-foreground relative m-4 hidden min-h-[900px] flex-[1_1_560px] flex-col justify-between overflow-hidden rounded-[32px] p-12 min-[860px]:flex">
      <svg
        aria-hidden="true"
        className="text-hero-foreground absolute -right-[260px] -bottom-[220px] opacity-[0.14]"
        height="700"
        viewBox="0 0 700 700"
        width="700"
      >
        <rect fill="none" height="600" stroke="currentColor" strokeWidth="4" width="600" x="50" y="50" />
        <line stroke="currentColor" strokeWidth="4" x1="50" x2="650" y1="350" y2="350" />
        <line stroke="currentColor" strokeWidth="3" x1="50" x2="650" y1="240" y2="240" />
        <line stroke="currentColor" strokeWidth="3" x1="50" x2="650" y1="460" y2="460" />
        <line stroke="currentColor" strokeWidth="3" x1="350" x2="350" y1="50" y2="240" />
      </svg>

      <Link className="relative w-fit rounded-md outline-none focus-visible:ring-3 focus-visible:ring-hero-foreground/60" href="/">
        <RallyHubLogo />
      </Link>

      <div className="relative flex flex-col gap-7">
        <h2 className="font-heading max-w-[480px] text-[60px] leading-[0.98] font-extrabold tracking-[-2px]">
          Your court is <span className="text-ball">waiting.</span>
        </h2>
        <div className="flex max-w-[380px] flex-col gap-3">
          <div className="bg-card text-card-foreground shadow-ink/20 flex -rotate-2 items-center gap-3 rounded-[20px] px-4 py-3.5 shadow-[0_16px_32px]">
            <span className="bg-success text-hero-foreground flex size-10 items-center justify-center rounded-full">
              <RiCheckLine aria-hidden="true" className="size-[18px]" />
            </span>
            <span className="flex flex-col">
              <span className="text-[15px] font-bold">{BOOKED_CARD.title}</span>
              <span className="text-muted-foreground text-[13px]">{BOOKED_CARD.detail}</span>
            </span>
          </div>
          <div className="bg-coral text-coral-foreground ml-10 flex rotate-[1.5deg] items-center justify-between rounded-[20px] px-4 py-3.5">
            <span className="flex flex-col">
              <span className="text-[15px] font-bold">{OPEN_PLAY_CARD.title}</span>
              <span className="text-[13px]">{OPEN_PLAY_CARD.detail}</span>
            </span>
            <span className="bg-ink text-ink-foreground rounded-full px-3 py-2 text-xs font-bold">Join</span>
          </div>
        </div>
      </div>

      <span className="text-hero-muted relative text-sm">Pickleball courts and Open Play across Cebu.</span>
    </aside>
  )
}

export { AuthBrandPanel }
