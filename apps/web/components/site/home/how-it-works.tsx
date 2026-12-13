import {
  CalendarCheckIcon,
  SearchIcon,
  UsersIcon,
  type LucideIcon,
} from "lucide-react"

import { Reveal } from "./reveal"
import { ScrollFocus, ScrollStory, StoryBar } from "./scroll-fx"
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
      <ScrollStory className="relative mx-auto max-w-[1280px] px-4 pt-20 md:px-8 md:pt-28 lg:grid lg:grid-cols-[minmax(0,.85fr)_minmax(0,1.15fr)] lg:gap-16">
        {/* Pinned beside the steps from lg up while they scroll past. */}
        <div className="lg:sticky lg:top-28 lg:self-start">
          <Reveal
            as="h2"
            className="mb-10 max-w-[16ch] font-heading text-[clamp(30px,4.2vw,48px)] leading-[1.1] font-semibold tracking-[-0.03em] text-balance lg:mb-6"
          >
            From search to serve
          </Reveal>
          <p className="mb-6 hidden max-w-[34ch] text-base text-muted-foreground lg:block">
            Three quick steps from finding a court to filling your game.
          </p>
          <StoryBar className="hidden lg:block" />
        </div>
        <ol className="grid gap-0 md:max-lg:grid-cols-3 md:max-lg:gap-8 lg:gap-24 lg:py-10">
          {STEPS.map((step, i) => {
            const Icon = step.icon
            const last = i === STEPS.length - 1
            return (
              <Reveal
                as="li"
                className="relative grid grid-cols-[auto_1fr] gap-x-5 pb-10 last:pb-0 md:max-lg:flex md:max-lg:flex-col md:max-lg:pb-0"
                key={step.title}
              >
                <ScrollFocus className="contents lg:grid lg:grid-cols-[auto_1fr] lg:gap-x-5">
                  {/* connector: vertical on phones, horizontal from md; draws in after its step */}
                  {last ? null : (
                    <span
                      aria-hidden
                      className="rh-connector absolute top-14 bottom-2 left-6 w-px -translate-x-1/2 bg-border md:max-lg:top-6 md:max-lg:right-[-2rem] md:max-lg:bottom-auto md:max-lg:left-14 md:max-lg:h-px md:max-lg:w-auto md:max-lg:translate-x-0 md:max-lg:-translate-y-1/2 lg:-bottom-24"
                    />
                  )}
                  <span className="relative z-10 grid size-12 place-items-center rounded-full bg-ball text-ball-foreground">
                    <Icon aria-hidden className="size-5" />
                  </span>
                  <div className="md:max-lg:mt-5 md:max-lg:flex md:max-lg:flex-1 md:max-lg:flex-col">
                    <h3 className="flex min-h-12 items-center font-heading text-2xl font-semibold md:max-lg:min-h-0">
                      {step.title}
                    </h3>
                    <p className="mt-1 max-w-[40ch] text-base text-muted-foreground">
                      {step.body}
                    </p>
                    <ul className="mt-4 flex flex-wrap gap-2 md:max-lg:mt-auto md:max-lg:pt-4">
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
                </ScrollFocus>
              </Reveal>
            )
          })}
        </ol>
      </ScrollStory>
    </section>
  )
}

export { HowItWorks }
