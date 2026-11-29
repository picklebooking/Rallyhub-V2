"use client"

import { useEffect, useState } from "react"

import { cn } from "@workspace/ui/lib/utils"

const STEPS = [
  {
    title: "Find a court",
    body: "Compare venues and check their live court availability.",
  },
  {
    title: "Reserve the slot",
    body: "Select your times, reserve them, then pay the venue directly. The venue confirms your booking.",
  },
  {
    title: "Open the game",
    body: "Turn spare spots into an Open Play listing or share a join link with your group.",
  },
]

const SCENES = [
  [
    ["Search", "Venue or area"],
    ["Pick a court", "Live availability"],
    ["Compare", "Rates and hours"],
  ],
  [
    ["Pick your slots", "Court and time"],
    ["Pay the venue", "Then tap “I’ve paid”"],
    ["Venue confirms", "✓"],
  ],
  [
    ["Open Play", "Share the spare spots"],
    ["Join link", "Copy and send"],
    ["Players join", "Before you arrive"],
  ],
]

function HowItWorks() {
  const [active, setActive] = useState(0)

  useEffect(() => {
    const t = setTimeout(() => setActive((i) => (i + 1) % STEPS.length), 5000)
    return () => clearTimeout(t)
  }, [active])

  return (
    <section
      className="mx-auto max-w-[1280px] px-4 pt-20 md:px-8 md:pt-28"
      id="how-it-works"
    >
      <h2 className="mb-9 max-w-[16ch] font-heading text-[clamp(30px,4.2vw,48px)] leading-[1.1] font-semibold tracking-[-0.02em] text-balance">
        From search to serve
      </h2>
      <div className="grid items-stretch gap-10 lg:grid-cols-[1fr_1.1fr]">
        <div aria-label="How booking works" role="tablist">
          {STEPS.map((s, i) => (
            <button
              aria-selected={i === active}
              className={cn(
                "mb-2 grid w-full grid-cols-[auto_1fr] gap-x-[18px] gap-y-1.5 rounded-3xl border border-transparent p-[22px] text-left outline-none transition-[background-color,border-color] duration-500 hover:bg-card focus-visible:ring-3 focus-visible:ring-ring/50",
                i === active && "border-border bg-card"
              )}
              key={s.title}
              onClick={() => setActive(i)}
              role="tab"
              type="button"
            >
              <span
                className={cn(
                  "row-span-2 grid size-10 place-items-center rounded-full bg-muted text-sm font-semibold transition-colors duration-500",
                  i === active && "bg-ball text-ball-foreground"
                )}
              >
                {i + 1}
              </span>
              <h3 className="self-center font-heading text-[26px] font-semibold">{s.title}</h3>
              <p
                className={cn(
                  "col-start-2 max-h-0 overflow-hidden text-muted-foreground opacity-0 transition-[max-height,opacity] duration-500",
                  i === active && "max-h-32 opacity-100"
                )}
              >
                {s.body}
              </p>
              <span
                className={cn(
                  "col-span-2 mt-3.5 h-[3px] overflow-hidden rounded-full bg-muted opacity-0",
                  i === active && "opacity-100"
                )}
              >
                {i === active ? <i className="rh-fill block h-full w-0 bg-primary" key={active} /> : null}
              </span>
            </button>
          ))}
        </div>
        <div className="relative grid min-h-[380px] place-items-center overflow-hidden rounded-[32px] bg-muted p-6">
          {SCENES.map((rows, si) => (
            <div
              aria-hidden={si !== active}
              className={cn(
                "pointer-events-none absolute inset-6 grid translate-y-6 scale-[.97] place-items-center opacity-0 transition-[opacity,transform] duration-500",
                si === active && "pointer-events-auto translate-y-0 scale-100 opacity-100"
              )}
              key={si}
            >
              <div className="grid w-[min(100%,380px)] gap-3 rounded-[22px] border border-border bg-card p-5">
                {rows.map(([a, b], ri) => (
                  <div
                    className={cn(
                      "flex items-center justify-between gap-3 rounded-2xl bg-background px-3.5 py-3 text-[15px] font-medium",
                      ri === 1 && "bg-ball text-ball-foreground"
                    )}
                    key={a}
                  >
                    <span>{a}</span>
                    <span className="text-sm">{b}</span>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

export { HowItWorks }
