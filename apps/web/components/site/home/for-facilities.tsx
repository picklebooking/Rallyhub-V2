import Link from "next/link"
import {
  ArrowRightIcon,
  BuildingIcon,
  ClockIcon,
  ShieldCheckIcon,
  SlidersHorizontalIcon,
  type LucideIcon,
} from "lucide-react"

const CAPABILITIES: { icon: LucideIcon; title: string; body: string }[] = [
  {
    icon: ClockIcon,
    title: "Opening hours per venue",
    body: "Bookings are checked against them in the venue's own timezone.",
  },
  {
    icon: SlidersHorizontalIcon,
    title: "Booking rules you set",
    body: "Each venue keeps its own rules, enforced on every booking.",
  },
  {
    icon: ShieldCheckIcon,
    title: "Staff roles",
    body: "Give staff access to the whole business or to one venue.",
  },
  {
    icon: BuildingIcon,
    title: "One business, many venues",
    body: "Manage every location and its courts from one account.",
  },
]

const PREVIEW_ROWS = [
  ["Status", "Active or paused"],
  ["Opening hours", "Set per day"],
  ["Booking rules", "Per venue"],
  ["Courts", "Open or in maintenance"],
  ["Staff", "Tenant-wide or this venue"],
]

function ForFacilities() {
  return (
    <section
      className="mx-auto mt-20 max-w-[1280px] px-4 md:mt-28 md:px-8"
      id="for-facilities"
    >
      <div className="grid gap-10 rounded-[28px] bg-ink-band p-6 text-hero-foreground md:rounded-[40px] md:p-12 lg:grid-cols-[1.1fr_1fr] lg:items-center lg:gap-14 lg:p-16">
        <div>
          <h2 className="max-w-[18ch] font-heading text-[clamp(30px,4.2vw,48px)] leading-[1.1] font-bold tracking-[-0.03em] text-balance">
            Run your courts on your own rules
          </h2>
          <p className="mt-4 max-w-[48ch] text-base text-hero-muted">
            Owners and staff get real venue tools: rules per venue, opening
            hours, and roles for your team.
          </p>
          <ul className="mt-8 grid gap-5">
            {CAPABILITIES.map(({ icon: Icon, title, body }) => (
              <li className="flex gap-4" key={title}>
                <span className="grid size-11 shrink-0 place-items-center rounded-full bg-hero-foreground/10">
                  <Icon aria-hidden className="size-5" />
                </span>
                <div>
                  <h3 className="text-base font-semibold">{title}</h3>
                  <p className="mt-0.5 text-base text-hero-muted">{body}</p>
                </div>
              </li>
            ))}
          </ul>
          <div className="mt-9 flex flex-wrap gap-3">
            <Link
              className="group inline-flex min-h-12 items-center gap-2 rounded-full bg-ball px-6 text-base font-semibold text-ball-foreground outline-none transition-colors hover:bg-ball/90 focus-visible:ring-3 focus-visible:ring-hero-foreground/60 motion-reduce:transition-none"
              href="/sign-up"
            >
              Request access
              <ArrowRightIcon
                aria-hidden
                className="size-4 transition-transform duration-300 group-hover:translate-x-1 motion-reduce:transition-none"
              />
            </Link>
            <Link
              className="inline-flex min-h-12 items-center rounded-full border border-hero-foreground/35 px-6 text-base font-semibold outline-none transition-colors hover:border-hero-foreground focus-visible:ring-3 focus-visible:ring-hero-foreground/60 motion-reduce:transition-none"
              href="/sign-in"
            >
              Venue dashboard
            </Link>
          </div>
        </div>
        <div
          aria-label="Venue settings preview"
          className="rounded-3xl border border-hero-foreground/15 bg-hero-foreground/5 p-5 shadow-lg md:p-6"
          role="group"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4">
            <p className="font-heading text-lg font-bold">Venue settings</p>
            <span className="rounded-full bg-hero-foreground/10 px-3 py-1 text-[11px] font-semibold tracking-[.08em] uppercase">
              Preview
            </span>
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
        </div>
      </div>
    </section>
  )
}

export { ForFacilities }
