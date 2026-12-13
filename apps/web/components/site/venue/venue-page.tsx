"use client"
import { useEffect, useRef, useState } from "react"
import Link from "next/link"
import { motion, useReducedMotion } from "framer-motion"
import type { PublicVenueResponse } from "@workspace/shared"
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@workspace/ui/components/breadcrumb"
import { Button } from "@workspace/ui/components/button"
import { SiteHeader } from "@/components/site/shell/site-header"
import {
  fadeUp,
  staggerContainer,
} from "@/components/site/shell/motion-presets"
import { usePublicVenue } from "@/hooks/public/use-public-venue"
import { useVenueSelection } from "@/hooks/booking/use-venue-selection"
import { useReserveFlow } from "@/hooks/booking/use-reserve-flow"
import { useEquipmentCart } from "@/hooks/booking/use-equipment-cart"
import { formatPrice, sumPrices } from "@/lib/booking/money"
import { BookingFlow } from "./booking-flow/booking-flow"
import type { BookingContext } from "./booking-flow/types"
import { VenueAbout, VenueLocation } from "./venue-about"
import { VenueBookCard } from "./venue-book-card"
import { VenueHero } from "./venue-hero"
import { VenueOpenPlay } from "./venue-open-play"
import { VenuePageSkeleton } from "./venue-page-skeleton"

type VenuePageProps = {
  slug: string
  nowMs: number
  initialVenue: PublicVenueResponse
  initialDate?: string
  resume?: boolean
}
function VenuePage({
  slug,
  nowMs,
  initialVenue,
  initialDate,
  resume,
}: VenuePageProps) {
  const query = usePublicVenue(slug, initialVenue)
  if (query.isPending) return <VenuePageSkeleton />
  if (query.isError)
    return (
      <div role="alert" className="p-8">
        <p>Couldn&apos;t load this venue.</p>
        <Button onClick={() => query.refetch()} variant="outline">
          Try again
        </Button>
      </div>
    )
  return (
    <VenueContent
      key={`${query.data.id}|${initialDate ?? ""}|${resume ? "resume" : "details"}`}
      nowMs={nowMs}
      venue={query.data}
      initialDate={initialDate}
      resume={resume}
    />
  )
}

type Mode = "details" | "booking"

const SECTIONS = [
  ["Open Play", "open-play"],
  ["About", "about"],
  ["Location", "location"],
] as const

// The phone site header is sticky (h-16), so the in-page nav and section
// anchors sit below it; from md up the header scrolls away.
const SECTION_ANCHOR = "scroll-mt-32 md:scroll-mt-20"

function VenueContent({
  venue,
  nowMs,
  initialDate,
  resume,
}: {
  venue: PublicVenueResponse
  nowMs: number
  initialDate?: string
  resume?: boolean
}) {
  const selection = useVenueSelection(venue, nowMs, initialDate, resume)
  const equipment = useEquipmentCart(venue.slug, selection.converted.items)
  const flow = useReserveFlow(venue, selection, equipment)
  const count = selection.selected.length
  // Court prices plus rentals; display only, the server prices the booking.
  const total =
    selection.subtotal === undefined
      ? undefined
      : formatPrice(sumPrices([selection.subtotal, equipment.subtotal]))
  // A failed stock check stays visible with a retry, so selected rentals are
  // never silently dropped from checkout.
  const hasAddons =
    (venue.bookingReady &&
      (equipment.offered || equipment.status === "error")) ||
    flow.allowOpenPlay
  const ctx: BookingContext = {
    venue,
    selection,
    equipment,
    flow,
    total,
    count,
    hasAddons,
  }

  // Only a sign-in resume opens booking; a date link first shows venue details.
  const [mode, setMode] = useState<Mode>(
    resume && venue.bookingReady && venue.acceptingBookings
      ? "booking"
      : "details"
  )
  const reduce = useReducedMotion()
  // Switching modes swaps the whole page body, so start it from the top.
  const shownMode = useRef(mode)
  useEffect(() => {
    if (shownMode.current === mode) return
    shownMode.current = mode
    window.scrollTo({ top: 0, behavior: "auto" })
  }, [mode])

  const facts = [
    { k: "Courts", v: String(venue.courtCount) },
    { k: "Time zone", v: venue.timezone },
    ...(venue.hourlyRate === null
      ? []
      : [{ k: "Hourly rate", v: formatPrice(venue.hourlyRate) }]),
  ]
  const reveal = {
    initial: reduce ? false : ("hidden" as const),
    animate: "show" as const,
  }

  return (
    <div className="min-h-svh bg-background font-sans text-foreground">
      <SiteHeader
        announcement={{
          text: "Short a player? Share an Open Play link and fill the game",
          shortText: "Short a player? Try Open Play",
          href: "/open-play",
        }}
      />
      {mode === "booking" && venue.acceptingBookings ? (
        <main className="mx-auto w-full max-w-[1280px] overflow-x-clip px-4 pb-24 md:px-8">
          <BookingFlow ctx={ctx} onExit={() => setMode("details")} />
        </main>
      ) : (
        <motion.main
          {...reveal}
          className="mx-auto max-w-[1280px] px-4 pb-32 md:px-8 lg:pb-24"
          variants={staggerContainer}
        >
          <motion.div variants={fadeUp}>
            <Breadcrumb className="pt-5 pb-4 md:pt-7">
              <BreadcrumbList>
                <BreadcrumbItem>
                  <BreadcrumbLink asChild>
                    <Link
                      className="inline-flex min-h-11 items-center rounded-md outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
                      href="/venues"
                    >
                      Courts
                    </Link>
                  </BreadcrumbLink>
                </BreadcrumbItem>
                <BreadcrumbSeparator />
                <BreadcrumbItem className="min-w-0">
                  <BreadcrumbPage className="truncate font-semibold">
                    {venue.name}
                  </BreadcrumbPage>
                </BreadcrumbItem>
              </BreadcrumbList>
            </Breadcrumb>
          </motion.div>
          <motion.div variants={fadeUp}>
            <VenueHero facts={facts} venue={venue} />
          </motion.div>
          {!venue.bookingReady || !venue.acceptingBookings ? (
            // The lg+ book card carries this notice itself.
            <motion.p
              className="mt-6 rounded-2xl border border-border bg-secondary p-4 font-semibold text-secondary-foreground lg:hidden"
              role="status"
              variants={fadeUp}
            >
              {venue.acceptingBookings
                ? "Online booking isn't available yet"
                : "This venue is not taking online bookings right now"}
            </motion.p>
          ) : null}
          <div className="mt-8 grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_360px]">
            <motion.div className="min-w-0" variants={fadeUp}>
              <nav
                aria-label="On this page"
                className="sticky top-16 z-10 -mx-4 flex gap-1 overflow-x-auto border-b border-border bg-background px-2 md:top-0 md:mx-0 md:px-0"
              >
                {SECTIONS.map(([label, id]) => (
                  <a
                    className="min-h-12 shrink-0 content-center rounded-md px-4 py-3 text-[15px] font-semibold text-muted-foreground transition-colors outline-none hover:text-primary focus-visible:ring-3 focus-visible:ring-ring/50"
                    href={`#${id}`}
                    key={id}
                  >
                    {label}
                  </a>
                ))}
              </nav>
              <div className="flex flex-col gap-14 pt-8">
                <section className={SECTION_ANCHOR} id="open-play">
                  <VenueOpenPlay venueId={venue.id} venueName={venue.name} />
                </section>
                <section className={SECTION_ANCHOR} id="about">
                  <VenueAbout venue={venue} />
                </section>
                <section className={SECTION_ANCHOR} id="location">
                  <VenueLocation venue={venue} />
                </section>
              </div>
            </motion.div>
            <VenueBookCard onBook={() => setMode("booking")} venue={venue} />
          </div>
        </motion.main>
      )}
    </div>
  )
}
export { VenuePage }
