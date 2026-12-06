import {
  CalendarCheckIcon,
  SearchIcon,
  UsersIcon,
  type LucideIcon,
} from "lucide-react"

import { Reveal } from "./reveal"
import { SectionDecor } from "./section-decor"

const STEPS: {
  icon: LucideIcon
  title: string
  body: string
  chips: string[]
}[] = [
  {
    icon: SearchIcon,
    title: "Find a court",
    body: "Browse venues, compare prices and see which hours are open right now.",
    chips: ["Search by area", "Rates and hours"],
  },
  {
    icon: CalendarCheckIcon,
    title: "Reserve the slot",
    body: "Tap the hours you want and reserve them. Pay the venue directly and they confirm your booking.",
    chips: ["Pick your hours", "Pay the venue"],
  },
  {
    icon: UsersIcon,
    title: "Open the game",
    body: "Got a spare spot? List it on Open Play or share a link, and players join before you arrive.",
    chips: ["List a game", "Share a link"],
  },
]

function HowItWorks() {
  return (
    <section className="relative isolate overflow-x-clip" id="how-it-works">
      <SectionDecor zone="how" />
      <div className="relative mx-auto max-w-[1280px] px-4 pt-20 md:px-8 md:pt-28">
        <Reveal
          as="h2"
          className="mb-10 max-w-[16ch] font-heading text-[clamp(30px,4.2vw,48px)] leading-[1.1] font-bold tracking-[-0.03em] text-balance"
        >
          From search to serve
        </Reveal>
        <ol className="grid gap-0 md:grid-cols-3 md:gap-8">
          {STEPS.map((step, i) => {
            const Icon = step.icon
            const last = i === STEPS.length - 1
            return (
              <Reveal
                as="li"
                className="relative grid grid-cols-[auto_1fr] gap-x-5 pb-10 last:pb-0 md:flex md:flex-col md:pb-0"
                key={step.title}
              >
                {/* connector: vertical on phones, horizontal from md; draws in after its step */}
                {last ? null : (
                  <span
                    aria-hidden
                    className="rh-connector absolute top-14 bottom-2 left-6 w-px -translate-x-1/2 bg-border md:top-6 md:right-[-2rem] md:bottom-auto md:left-14 md:h-px md:w-auto md:translate-x-0 md:-translate-y-1/2"
                  />
                )}
                <span className="relative z-10 grid size-12 place-items-center rounded-full bg-ball text-ball-foreground">
                  <Icon aria-hidden className="size-5" />
                </span>
                <div className="md:mt-5 md:flex md:flex-1 md:flex-col">
                  <h3 className="flex min-h-12 items-center font-heading text-2xl font-bold md:min-h-0">
                    {step.title}
                  </h3>
                  <p className="mt-1 max-w-[40ch] text-base text-muted-foreground">
                    {step.body}
                  </p>
                  <ul className="mt-4 flex flex-wrap gap-2 md:mt-auto md:pt-4">
                    {step.chips.map((chip) => (
                      <li
                        className="rounded-full bg-blue-soft px-3 py-1.5 text-sm font-medium text-blue-soft-foreground"
                        key={chip}
                      >
                        {chip}
                      </li>
                    ))}
                  </ul>
                </div>
              </Reveal>
            )
          })}
        </ol>
      </div>
    </section>
  )
}

export { HowItWorks }
