"use client"
import type { CSSProperties, ReactNode } from "react"
import Link from "next/link"
import { motion, useReducedMotion } from "framer-motion"
import type { ReservationResponse } from "@workspace/shared"
import { Button } from "@workspace/ui/components/button"
import { cn } from "@workspace/ui/lib/utils"
import type { reservationView } from "@/lib/booking/reservation-view"

type ReservationView = ReturnType<typeof reservationView>

function VenueContact({
  venue,
}: {
  venue: { name: string; phone: string | null; email: string | null }
}) {
  return (
    <div className="flex flex-wrap items-center gap-x-3 text-sm">
      <span>{venue.name}</span>
      {venue.phone ? (
        <a
          className="min-h-11 content-center rounded-md font-semibold text-primary underline outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
          href={`tel:${venue.phone.replace(/[^+\d]/g, "")}`}
        >
          {venue.phone}
        </a>
      ) : null}
      {venue.email ? (
        <a
          className="min-h-11 content-center rounded-md font-semibold break-all text-primary underline outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
          href={`mailto:${venue.email}`}
        >
          {venue.email}
        </a>
      ) : null}
    </div>
  )
}

/** Page intro for the payment step and for ended (expired, cancelled, taken) reservations. */
function ReservationStatusBanner({
  view,
  eyebrow,
}: {
  view: ReservationView
  eyebrow: string
}) {
  return (
    <section className="rh-rise flex flex-col gap-2">
      <p className="text-sm font-semibold text-muted-foreground">{eyebrow}</p>
      <h1 className="font-heading text-3xl font-semibold tracking-normal text-balance md:text-4xl">
        {view.title}
      </h1>
      <p className="max-w-[60ch] text-muted-foreground">{view.description}</p>
      {view.contact ? <VenueContact venue={view.contact} /> : null}
    </section>
  )
}

/** Status pill for a submitted or confirmed booking. */
function ReservationStatusPill({
  status,
}: {
  status: ReservationResponse["status"]
}) {
  const confirmed = status === "CONFIRMED"
  return (
    <span
      className={cn(
        "inline-flex min-h-8 items-center gap-2 rounded-full px-3.5 text-[13px] font-semibold",
        confirmed
          ? "bg-success-soft text-success-soft-foreground"
          : "bg-blue-soft text-blue-soft-foreground"
      )}
    >
      <span
        aria-hidden="true"
        className={cn(
          "size-2 rounded-full",
          confirmed ? "bg-success" : "bg-primary motion-safe:animate-pulse"
        )}
      />
      {confirmed ? "Confirmed" : "Awaiting venue"}
    </span>
  )
}

function rise(delayMs: number): CSSProperties {
  return { "--rise-delay": `${delayMs}ms` } as CSSProperties
}

/** Lime check with ring waves for a submitted or confirmed booking. */
function SuccessMark() {
  const reduce = useReducedMotion()
  return (
    <div className="relative grid size-[120px] place-items-center">
      {reduce
        ? null
        : [0, 1.1].map((delay) => (
            <motion.span
              animate={{ scale: [1, 1.55], opacity: [0.45, 0] }}
              aria-hidden="true"
              className="absolute inset-0 rounded-full bg-ball"
              key={delay}
              transition={{
                duration: 2.2,
                delay,
                ease: "easeOut",
                repeat: Infinity,
              }}
            />
          ))}
      <span className="rh-pop relative grid size-24 place-items-center rounded-full bg-ball">
        <svg
          aria-hidden="true"
          className="rh-draw size-[52px] fill-none stroke-ball-foreground"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth="4.5"
          viewBox="0 0 52 52"
        >
          <path d="M13 27l9 9 17-19" />
        </svg>
      </span>
    </div>
  )
}

/** Replaces the payment step once payment is submitted or the venue confirms. */
function PaymentSuccess({
  view,
  status,
  venueSlug,
  receipt,
  children,
}: {
  view: ReservationView
  status: ReservationResponse["status"]
  venueSlug: string
  receipt: ReactNode
  /** Extra content between the receipt and the actions, such as the proof form. */
  children?: ReactNode
}) {
  return (
    <section className="flex flex-col items-center gap-6 py-4 text-center">
      <SuccessMark />
      <div
        className="rh-rise flex flex-col items-center gap-2"
        style={rise(250)}
      >
        <h1 className="font-heading text-3xl font-semibold tracking-normal text-balance md:text-4xl">
          {view.title}
        </h1>
        <p className="max-w-[48ch] text-muted-foreground">{view.description}</p>
        {status === "PAYMENT_SUBMITTED" ? (
          <p className="max-w-[48ch] text-sm text-muted-foreground">
            Your court time stays reserved while the venue checks your payment.
          </p>
        ) : null}
      </div>
      <div className="rh-rise w-full max-w-[540px]" style={rise(380)}>
        {receipt}
      </div>
      {children ? (
        <div
          className="rh-rise w-full max-w-[540px] text-left"
          style={rise(460)}
        >
          {children}
        </div>
      ) : null}
      <div
        className="rh-rise flex flex-wrap justify-center gap-3"
        style={rise(540)}
      >
        <Button asChild className="min-h-11 rounded-full px-6">
          <Link href="/bookings">View in My bookings</Link>
        </Button>
        <Button
          asChild
          className="min-h-11 rounded-full px-6"
          variant="outline"
        >
          <Link href={`/venues/${venueSlug}`}>Back to venue</Link>
        </Button>
      </div>
    </section>
  )
}

export {
  PaymentSuccess,
  ReservationStatusBanner,
  ReservationStatusPill,
  VenueContact,
}
