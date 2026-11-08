import { RiCheckLine, RiCloseLine } from "@remixicon/react"
import Link from "next/link"

import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "@workspace/ui/components/empty"

import { PillLink } from "@/components/site/shell/pill-link"
import { SiteHeader } from "@/components/site/shell/site-header"
import { formatHour } from "@/lib/booking/availability-grid"
import { isBookingPreviewEnabled } from "@/lib/booking/preview"
import { groupBlocks, type BookingConfirmation } from "@/lib/booking/confirmation"
import { getSamplePrice, SAMPLE_COURTS } from "@/lib/booking/sample-availability"
import { mapsSearchUrl } from "@/lib/venues/maps"
import { SAMPLE_VENUES } from "@/lib/venues/sample-venues"

const peso = (n: number) => `₱${n.toLocaleString("en-PH")}`

function formatDate(date: string): string {
  const [y, m, d] = date.split("-").map(Number) as [number, number, number]
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  })
}

/** "7 – 9 PM", or "11 AM – 1 PM" when the block crosses noon. */
function formatRange(start: number, end: number): string {
  const s = formatHour(start)
  const e = formatHour(end)
  const sSuffix = s.slice(-2)
  const eSuffix = e.slice(-2)
  return sSuffix === eSuffix ? `${s.slice(0, -3)} – ${e}` : `${s} – ${e}`
}

function Shell({ children, title }: { children: React.ReactNode; title?: string }) {
  return (
    <div className="site-theme text-foreground min-h-svh font-sans">
      {title ? (
        // Phone board: close button and a centred title instead of the site header.
        <header className="bg-background border-border flex h-[60px] items-center justify-between border-b px-3 md:hidden">
          <Link
            aria-label="Close"
            className="focus-visible:ring-ring/50 flex size-11 items-center justify-center rounded-full outline-none focus-visible:ring-3"
            href="/"
          >
            <RiCloseLine aria-hidden="true" className="size-6" />
          </Link>
          <span className="text-[15px] font-bold">{title}</span>
          <span aria-hidden="true" className="size-11" />
        </header>
      ) : null}
      <div className={title ? "hidden md:block" : undefined}>
        <SiteHeader variant="compact" />
      </div>
      <div className="bg-muted min-h-[calc(100svh-73px)]">{children}</div>
    </div>
  )
}

function BookingConfirmedPage({ result }: { result: BookingConfirmation }) {
  if (!isBookingPreviewEnabled()) {
    return (
      <Shell>
        <main className="mx-auto max-w-[1072px] px-4 py-16">
          <Empty className="bg-card border">
            <EmptyHeader>
              <EmptyTitle className="font-heading text-2xl font-extrabold">Online booking isn&apos;t open yet</EmptyTitle>
              <EmptyDescription>No court has been reserved.</EmptyDescription>
            </EmptyHeader>
            <PillLink href="/venues" tone="primary">
              Browse venues
            </PillLink>
          </Empty>
        </main>
      </Shell>
    )
  }

  const venue = result.ok ? SAMPLE_VENUES.find((v) => v.id === result.slug) : undefined
  if (!result.ok || !venue) {
    return (
      <Shell>
        <main className="mx-auto max-w-[1072px] px-4 py-16">
          <Empty className="bg-card border">
            <EmptyHeader>
              <EmptyTitle className="font-heading text-2xl font-extrabold">We couldn&apos;t find that booking</EmptyTitle>
              <EmptyDescription>The link may be incomplete. Pick a court to start a new booking.</EmptyDescription>
            </EmptyHeader>
            <PillLink href="/venues" tone="primary">
              Browse venues
            </PillLink>
          </Empty>
        </main>
      </Shell>
    )
  }

  const blocks = groupBlocks(result.slots)
  const multi = blocks.length > 1
  const dateLabel = formatDate(result.date)
  const courtName = (i: number) => SAMPLE_COURTS[i]?.name ?? `Court ${i + 1}`

  const lines = blocks.map((b) => {
    const hours = b.endHour - b.startHour
    let price: number | null = 0
    for (let h = b.startHour; h < b.endHour; h++) {
      const p = getSamplePrice(h, venue.pricePerHour)
      price = p === null || price === null ? null : price + p
    }
    return { b, hours, price }
  })
  const showAmounts = lines.every((l) => l.price !== null)
  const total = lines.reduce((sum, l) => sum + (l.price ?? 0), 0)
  const mapsHref = mapsSearchUrl(venue.name, venue.address)

  return (
    <Shell title="Booking confirmed">
      <main className="mx-auto flex max-w-[1072px] flex-col gap-5 px-4 pt-7 pb-10 md:gap-7 md:pt-12 md:pb-20">
        <p className="bg-coral-soft text-foreground rounded-2xl px-4 py-3 text-center text-sm font-bold" role="status">
          Preview — no court has been reserved
        </p>
        <div className="flex flex-col items-center gap-2.5 text-center md:gap-3">
          <span className="bg-ball border-ball-foreground flex size-16 items-center justify-center rounded-full border-[3px] md:size-[72px]">
            <RiCheckLine aria-hidden="true" className="text-ball-foreground size-[30px] md:size-[34px]" />
          </span>
          <h1 className="font-heading text-[38px] font-extrabold tracking-[-1px] md:text-[52px] md:tracking-[-1.5px]">You&apos;re booked!</h1>
          <p className="text-muted-foreground text-sm md:text-[17px]">{venue.address}</p>
        </div>

        <div className="flex flex-col items-start gap-5 md:flex-row">
          <section className="bg-hero text-hero-foreground w-full min-w-0 flex-1 overflow-hidden rounded-3xl md:rounded-[28px]">
            <div className="flex flex-col gap-3.5 p-[22px] md:gap-[18px] md:p-7">
              <span className="text-hero-muted text-xs font-bold tracking-[1px] md:text-[13px]">COURT BOOKING</span>
              <h2 className="font-heading text-[26px] leading-[1.05] font-extrabold md:text-[32px]">
                {venue.name}
                {multi ? null : (
                  <>
                    <span className="md:hidden"> · </span>
                    <br className="max-md:hidden" />
                    {courtName(blocks[0]!.court)}
                  </>
                )}
              </h2>
              <div className="grid grid-cols-2 gap-3.5 md:gap-4">
                <Field label="DATE">
                  <span className="font-heading text-[19px] font-bold md:text-[22px]">{dateLabel}</span>
                </Field>
                {multi ? null : (
                  <Field label="TIME">
                    <span className="font-heading text-[19px] font-bold md:text-[22px]">{formatRange(blocks[0]!.startHour, blocks[0]!.endHour)}</span>
                  </Field>
                )}
                <Field label="WHERE">
                  <span className="text-sm font-semibold md:text-[15px]">{venue.area}</span>
                </Field>
              </div>
              {multi ? (
                <ul className="border-hero-foreground/25 flex flex-col gap-2 border-t pt-3.5">
                  {blocks.map((b) => (
                    <li className="flex items-baseline justify-between gap-3" key={`${b.court}-${b.startHour}`}>
                      <span className="text-hero-muted text-xs font-bold">{courtName(b.court).toUpperCase()}</span>
                      <span className="font-heading text-[19px] font-bold md:text-[22px]">{formatRange(b.startHour, b.endHour)}</span>
                    </li>
                  ))}
                </ul>
              ) : null}
            </div>
            <div aria-hidden="true" className="flex items-center">
              <span className="bg-muted -ml-3 size-6 rounded-full md:-ml-3.5 md:size-7" />
              <span className="border-hero-foreground/40 flex-1 border-t-2 border-dashed" />
              <span className="bg-muted -mr-3 size-6 rounded-full md:-mr-3.5 md:size-7" />
            </div>
            <div className="grid grid-cols-2 gap-2 px-[22px] pt-4 pb-[22px] md:flex md:flex-wrap md:gap-2.5 md:px-7 md:pt-5 md:pb-7">
              <a
                className="border-hero-foreground hover:bg-hero-foreground/10 inline-flex min-h-12 items-center justify-center rounded-full border-2 px-4 text-sm font-bold transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50 md:min-h-11"
                href={mapsHref}
                rel="noreferrer"
                target="_blank"
              >
                <span className="md:hidden">Directions</span>
                <span className="max-md:hidden">Get directions</span>
              </a>
            </div>
          </section>

          <section className="bg-card text-card-foreground flex w-full min-w-0 flex-1 flex-col gap-3.5 rounded-3xl p-5 md:rounded-[28px] md:p-7">
            <h2 className="font-heading text-[21px] font-extrabold md:text-2xl">Payment</h2>
            {lines.map(({ b, hours, price }) => (
              <div className="flex justify-between gap-3 text-[15px]" key={`${b.court}-${b.startHour}`}>
                <span className="text-muted-foreground">
                  {courtName(b.court)} · {hours} {hours === 1 ? "hour" : "hours"}
                </span>
                {showAmounts && price !== null ? <span>{peso(price)}</span> : null}
              </div>
            ))}
            {showAmounts ? (
              <div className="border-border flex justify-between border-t pt-3.5 text-[17px] font-extrabold md:text-lg">
                <span>Total</span>
                <span>{peso(total)}</span>
              </div>
            ) : null}
          </section>
        </div>

        <section className="bg-coral text-coral-foreground flex flex-col gap-3 rounded-3xl p-5 md:flex-row md:items-center md:justify-between md:gap-5 md:rounded-[28px] md:p-7">
          <div className="flex flex-col gap-1.5 md:flex-[1_1_380px]">
            <h2 className="font-heading text-[22px] leading-[1.1] font-extrabold md:text-[26px]">
              <span className="md:hidden">Short a player? Open the spot.</span>
              <span className="max-md:hidden">Short a player? Open the spot to the community.</span>
            </h2>
            <p className="text-sm md:text-[15px]">Turn your extra slot into Open Play and share one join link.</p>
          </div>
          <PillLink className="max-md:w-full" href="/open-play" tone="ink">
            Go to Open Play
          </PillLink>
        </section>
      </main>
    </Shell>
  )
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <span className="text-hero-muted flex flex-col gap-0.5 text-[11px] font-bold md:text-xs">
      {label}
      <span className="text-hero-foreground flex flex-col">{children}</span>
    </span>
  )
}

export { BookingConfirmedPage }
