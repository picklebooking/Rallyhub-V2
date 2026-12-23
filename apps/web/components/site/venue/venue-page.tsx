"use client"
import { useEffect, useRef } from "react"
import Link from "next/link"
import {
  MotionConfig,
  motion,
  useInView,
  useReducedMotion,
} from "framer-motion"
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
import { COURT_SETTING_OPTIONS } from "@/components/site/onboarding/onboard-steps"
import { BookingFlow } from "./booking-flow/booking-flow"
import type { BookingContext } from "./booking-flow/types"
import { SECTION_TITLE, VenueAbout, VenueLocation } from "./venue-about"
import { VenueAmenities } from "./venue-amenities"
import { VenueHero } from "./venue-hero"
import { VenueMobileBar } from "./venue-mobile-bar"
import { VenueOpenPlay } from "./venue-open-play"
import { VenuePageSkeleton } from "./venue-page-skeleton"
import { RatingLink } from "./reviews/rating-link"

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
  const equipment = useEquipmentCart(
    venue.slug,
    selection.converted.items,
    selection.restoredPicks
  )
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

  const ready = venue.bookingReady && venue.acceptingBookings
  const reduce = useReducedMotion()
  const bookRef = useRef<HTMLElement>(null)
  // Counts as in view once it clears the space the phone bar would cover.
  const bookInView = useInView(bookRef, { margin: "0px 0px -120px 0px" })
  const scrollToBooking = () =>
    bookRef.current?.scrollIntoView({
      behavior: reduce ? "auto" : "smooth",
      block: "start",
    })
  // Back from sign-in or email verification: go straight to the booking steps.
  useEffect(() => {
    if (resume) bookRef.current?.scrollIntoView({ block: "start" })
  }, [resume])

  const setting = COURT_SETTING_OPTIONS.find(
    (option) => option.value === venue.courtSetting
  )
  const facts = [
    { k: "Courts", v: String(venue.courtCount) },
    ...(setting
      ? [
          {
            k: "Type",
            v: setting.value === "BOTH" ? "Covered and open" : setting.label,
          },
        ]
      : []),
    ...(venue.hourlyRate === null
      ? []
      : [{ k: "From", v: `${formatPrice(venue.hourlyRate)} / hour` }]),
  ]
  const reveal = {
    initial: reduce ? false : ("hidden" as const),
    whileInView: "show" as const,
    viewport: { once: true, margin: "0px 0px -80px 0px" },
    variants: fadeUp,
  }

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-svh bg-background font-sans text-foreground">
        <SiteHeader
          announcement={{
            text: "Short a player? Share an Open Play link and fill the game",
            shortText: "Short a player? Try Open Play",
            href: "/open-play",
          }}
        />
        <main className="mx-auto w-full max-w-[1280px] overflow-x-clip px-4 pb-32 md:px-8 lg:pb-24">
          <motion.div
            animate="show"
            className="flex flex-col gap-5"
            initial={reduce ? false : "hidden"}
            variants={staggerContainer}
          >
            <motion.div variants={fadeUp}>
              <Breadcrumb className="pt-4 md:pt-7">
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
              <VenueHero
                facts={facts}
                onBook={ready ? scrollToBooking : undefined}
                venue={venue}
              />
            </motion.div>
          </motion.div>

          <div className="mt-4 md:mt-5">
            <VenueAmenities amenities={venue.amenities} />
          </div>

          <section
            aria-label="Book a court"
            className="mt-10 scroll-mt-20 md:mt-14 md:scroll-mt-6"
            id="book"
            ref={bookRef}
          >
            {ready ? (
              <BookingFlow ctx={ctx} />
            ) : (
              <p
                className="rounded-2xl border border-border bg-secondary p-4 font-semibold text-secondary-foreground"
                role="status"
              >
                {venue.acceptingBookings
                  ? "Online booking isn't available yet"
                  : "This venue is not taking online bookings right now"}
              </p>
            )}
          </section>

          <div className="mt-14 grid items-start gap-12 md:mt-20 lg:grid-cols-2">
            <motion.div {...reveal} className="flex min-w-0 flex-col gap-12">
              <VenueAbout venue={venue} />
              <section aria-labelledby="venue-reviews" className="grid gap-1">
                <h2 className={SECTION_TITLE} id="venue-reviews">
                  Reviews
                </h2>
                <RatingLink slug={venue.slug} />
              </section>
              <VenueOpenPlay venueId={venue.id} venueName={venue.name} />
            </motion.div>
            <motion.div {...reveal} className="min-w-0">
              <VenueLocation venue={venue} />
            </motion.div>
          </div>
        </main>
        <VenueMobileBar
          amount={
            count > 0
              ? (total ?? null)
              : venue.hourlyRate === null
                ? null
                : formatPrice(venue.hourlyRate)
          }
          caption={count > 0 ? "Your booking so far" : "From, per hour"}
          label={count > 0 ? "Continue" : "Book a court"}
          onPress={scrollToBooking}
          visible={ready && !bookInView}
        />
      </div>
    </MotionConfig>
  )
}
export { VenuePage }
