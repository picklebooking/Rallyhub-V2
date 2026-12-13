import Link from "next/link"
import { PlusIcon, UserIcon } from "lucide-react"

import { SampleTag } from "./sample-tag"

const SEATS = [true, true, false, false]

function CourtFromAbove() {
  return (
    <svg
      aria-hidden="true"
      className="size-full"
      preserveAspectRatio="xMidYMid meet"
      viewBox="0 0 440 200"
    >
      <rect className="fill-hero" height="200" width="440" />
      <rect
        className="fill-primary"
        height="180"
        rx="4"
        width="420"
        x="10"
        y="10"
      />
      <rect
        className="fill-hero-foreground/10"
        height="180"
        width="140"
        x="150"
        y="10"
      />
      <g className="stroke-hero-foreground/90" fill="none" strokeWidth="3">
        <rect height="180" width="420" x="10" y="10" />
        <line x1="220" x2="220" y1="10" y2="190" />
        <line x1="150" x2="150" y1="10" y2="190" />
        <line x1="290" x2="290" y1="10" y2="190" />
        <line x1="10" x2="150" y1="100" y2="100" />
        <line x1="290" x2="430" y1="100" y2="100" />
      </g>
      {[55, 145].map((cy) => (
        <circle
          className="fill-ball stroke-ball-foreground"
          cx="80"
          cy={cy}
          key={cy}
          r="17"
          strokeWidth="2"
        />
      ))}
      {[55, 145].map((cy) => (
        <circle
          className="stroke-hero-foreground"
          cx="360"
          cy={cy}
          fill="none"
          key={cy}
          r="17"
          strokeDasharray="5 5"
          strokeWidth="2.5"
        />
      ))}
      <circle className="fill-ball" cx="250" cy="72" r="8" />
    </svg>
  )
}

/** Sample Open Play game shown beside the hero. Clearly labeled as sample data. */
function GameTicket() {
  return (
    <article
      aria-label="Sample Open Play game"
      className="rh-rise self-start rounded-[28px] bg-card p-3.5 text-card-foreground shadow-xl [--rise-delay:210ms]"
    >
      <div className="aspect-[44/20] overflow-hidden rounded-[18px] bg-primary">
        <CourtFromAbove />
      </div>
      <div className="grid gap-3 px-1.5 pt-4 pb-1">
        <div className="flex flex-wrap items-baseline gap-x-2.5">
          <b className="font-heading text-[clamp(32px,7vw,40px)] leading-none font-semibold tracking-[-0.03em]">
            7:00 PM
          </b>
          <span className="text-base text-muted-foreground">
            Today · Court 2
          </span>
        </div>
        <div>
          <p className="text-[17px] font-semibold">Harbor Pickle Club</p>
          <p className="text-base text-muted-foreground">
            Cebu City · All levels
          </p>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-1.5">
            <div
              aria-label="2 of 4 seats taken"
              className="flex items-center gap-1.5"
              role="img"
            >
              {SEATS.map((taken, i) => (
                <span
                  className={
                    taken
                      ? "grid size-[30px] place-items-center rounded-full bg-ball text-ball-foreground ring-[1.5px] ring-ball-foreground/35 ring-inset"
                      : "grid size-[30px] place-items-center rounded-full border-2 border-dashed border-input text-muted-foreground"
                  }
                  key={i}
                >
                  {taken ? (
                    <UserIcon aria-hidden="true" className="size-4" />
                  ) : (
                    <PlusIcon aria-hidden="true" className="size-4" />
                  )}
                </span>
              ))}
            </div>
            <span className="ml-1.5 font-semibold text-ok">2 spots left</span>
          </div>
          <Link
            className="inline-flex min-h-11 items-center justify-center rounded-full bg-primary px-5 text-[15px] font-semibold text-primary-foreground transition-colors outline-none hover:bg-primary/90 focus-visible:ring-3 focus-visible:ring-ring/50 motion-reduce:transition-none"
            href="/open-play"
          >
            Join game
          </Link>
        </div>
        <div>
          <SampleTag>Sample game</SampleTag>
        </div>
      </div>
    </article>
  )
}

export { GameTicket }
