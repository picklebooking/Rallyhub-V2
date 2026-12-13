import Link from "next/link"
import {
  ArrowRightIcon,
  BuildingIcon,
  ClockIcon,
  ShieldCheckIcon,
  SlidersHorizontalIcon,
  type LucideIcon,
} from "lucide-react"

import { REQUEST_ACCESS_HREF } from "@/lib/site/request-access"

import { Reveal } from "./reveal"
import { SectionDecor } from "./section-decor"

const CAPABILITIES: { icon: LucideIcon; title: string; body: string }[] = [
  {
    icon: ClockIcon,
    title: "Your hours, your timezone",
    body: "Players can only book when you're open.",
  },
  {
    icon: SlidersHorizontalIcon,
    title: "Your booking rules",
    body: "Decide how far ahead players can book. Every booking follows your rules.",
  },
  {
    icon: ShieldCheckIcon,
    title: "Staff access that fits",
    body: "Give your team access to one venue or the whole business.",
  },
  {
    icon: BuildingIcon,
    title: "Many venues, one account",
    body: "Manage every location and its courts from a single business account.",
  },
]

const PREVIEW_ROWS = [
  ["Status", "Taking bookings or paused"],
  ["Opening hours", "Set per venue"],
  ["Booking rules", "Set per venue"],
  ["Courts", "Open or under maintenance"],
  ["Staff", "Whole business or one venue"],
]

function ForFacilities() {
  return (
    <section
      className="relative mx-auto mt-20 max-w-[1280px] px-4 md:mt-28 md:px-8"
      id="for-facilities"
    >
      <div className="relative isolate grid gap-10 overflow-clip rounded-[28px] bg-ink-band p-6 text-hero-foreground md:rounded-[40px] md:p-12 lg:grid-cols-[1.1fr_1fr] lg:items-center lg:gap-14 lg:p-16">
        <SectionDecor zone="facilities" />
        <div className="relative">
          <Reveal>
            <h2 className="max-w-[18ch] font-heading text-[clamp(30px,4.2vw,48px)] leading-[1.1] font-semibold tracking-[-0.03em] text-balance">
              Less admin. More games on your courts.
            </h2>
            <p className="mt-4 max-w-[48ch] text-base text-hero-muted">
              Set your hours, your rules and your team once. Players book what
              you allow and pay you directly.
            </p>
          </Reveal>
          <ul className="mt-8 grid gap-5">
            {CAPABILITIES.map(({ icon: Icon, title, body }) => (
              <Reveal as="li" className="flex gap-4" key={title} variant="left">
                <span className="grid size-11 shrink-0 place-items-center rounded-full bg-hero-foreground/10">
                  <Icon aria-hidden className="size-5" />
                </span>
                <div>
                  <h3 className="font-heading text-base font-semibold">{title}</h3>
                  <p className="mt-0.5 text-base text-hero-muted">{body}</p>
                </div>
              </Reveal>
            ))}
          </ul>
          <Reveal className="mt-9 flex flex-wrap gap-3">
            {REQUEST_ACCESS_HREF ? (
              <a
                className="group inline-flex min-h-12 items-center gap-2 rounded-full bg-ball px-6 text-base font-medium text-ball-foreground transition-colors outline-none hover:bg-ball/90 focus-visible:ring-3 focus-visible:ring-hero-foreground/60 motion-reduce:transition-none"
                href={REQUEST_ACCESS_HREF}
              >
                Request access
                <ArrowRightIcon
                  aria-hidden
                  className="size-4 transition-transform duration-300 group-hover:translate-x-1 motion-reduce:transition-none"
                />
              </a>
            ) : null}
            <Link
              className="inline-flex min-h-12 items-center rounded-full border border-hero-foreground/60 px-6 text-base font-medium transition-colors outline-none hover:border-hero-foreground focus-visible:ring-3 focus-visible:ring-hero-foreground/60 motion-reduce:transition-none"
              href="/sign-in"
            >
              Venue dashboard
            </Link>
          </Reveal>
        </div>
        <Reveal
          aria-label="Venue settings preview"
          className="relative rounded-3xl border border-hero-foreground/15 bg-hero-foreground/5 p-5 shadow-lg md:p-6"
          role="group"
          variant="right"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4">
            <p className="font-heading text-lg font-semibold">Venue settings</p>
            <p className="text-sm text-hero-muted">
              A sneak peek, coming soon
            </p>
          </div>
          <dl>
            {PREVIEW_ROWS.map(([label, value]) => (
              <div
                className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-t border-hero-foreground/15 py-3.5"
                key={label}
              >
                <dt className="text-base text-hero-muted">{label}</dt>
                <dd className="text-base font-medium">{value}</dd>
              </div>
            ))}
          </dl>
        </Reveal>
      </div>
    </section>
  )
}

export { ForFacilities }
