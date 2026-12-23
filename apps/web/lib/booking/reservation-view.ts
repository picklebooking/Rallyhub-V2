import { venueDate } from "./dates.ts"
import type {
  ReservationErrorBody,
  ReservationResponse,
} from "@workspace/shared"
export const PAYMENT_STEPS = [
  "1. Scan the QR and pay the exact amount",
  "2. Add your receipt screenshot or reference number",
  "3. Tap 'I've paid' once you've paid",
] as const
export const HOLD_ENDED_COPY =
  "Hold ended. If you've already paid, tap 'I've paid' and we'll keep your slot if it's still free"
export function holdCountdown(
  holdExpiresAt: string | null,
  nowMs: number
): { remainingSeconds: number; ended: boolean; label: string } {
  const end = holdExpiresAt ? Date.parse(holdExpiresAt) : 0
  const remainingSeconds = Number.isFinite(end)
    ? Math.max(0, Math.ceil((end - nowMs) / 1000))
    : 0
  return {
    remainingSeconds,
    ended: remainingSeconds === 0,
    label:
      remainingSeconds === 0
        ? HOLD_ENDED_COPY
        : `${Math.floor(remainingSeconds / 60)}:${String(remainingSeconds % 60).padStart(2, "0")} remaining`,
  }
}
function venueTime(
  iso: string,
  timezone: string,
  options: Intl.DateTimeFormatOptions
): string {
  if (!timezone) return "Time unavailable"
  try {
    return new Intl.DateTimeFormat("en-PH", {
      ...options,
      timeZone: timezone,
    }).format(new Date(iso))
  } catch {
    return "Time unavailable"
  }
}
export function formatHoldDeadline(iso: string, timezone: string): string {
  return venueTime(iso, timezone, {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  })
}
/** "3:42 PM", or "Dec 7, 3:42 PM" when the hold ends on another day in the venue zone. */
export function formatHoldUntil(
  iso: string,
  timezone: string,
  now: Date = new Date()
): string {
  const time = formatHoldDeadline(iso, timezone)
  const sameDay =
    venueDate(new Date(iso), timezone) === venueDate(now, timezone)
  if (sameDay) return time
  return `${venueTime(iso, timezone, { month: "short", day: "numeric" })}, ${time}`
}
export function formatReservationTime(iso: string, timezone: string): string {
  return venueTime(iso, timezone, {
    weekday: "short",
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  })
}
/** "Mon, Dec 7" and "3:00 PM – 5:00 PM" for one booked court, in the venue zone. */
export function formatReservationRange(
  startIso: string,
  endIso: string,
  timezone: string
): { date: string; time: string } {
  const time = (iso: string) =>
    venueTime(iso, timezone, {
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
    })
  return {
    date: venueTime(startIso, timezone, {
      weekday: "short",
      month: "short",
      day: "numeric",
    }),
    time: `${time(startIso)} – ${time(endIso)}`,
  }
}
export function reservationView(
  reservation: ReservationResponse,
  error?: ReservationErrorBody
) {
  const { status } = reservation
  const taken = error?.code === "SLOT_TAKEN_AFTER_EXPIRY"
  const contact = taken ? (error.venue ?? reservation.venue) : null
  const hasProof =
    !!reservation.proof.referenceNumber || reservation.proof.hasReceipt
  const title = taken
    ? `This slot was taken. Please contact ${contact!.name}`
    : status === "CONFIRMED"
      ? "Booking confirmed"
      : status === "CANCELLED"
        ? "Reservation cancelled"
        : status === "EXPIRED"
          ? "This reservation expired"
          : status === "PAYMENT_SUBMITTED"
            ? "Payment submitted"
            : "Complete your payment"
  const description = taken
    ? "The venue can help with your payment and booking."
    : status === "PAYMENT_SUBMITTED"
      ? "Payment submitted. The venue will confirm once they check their account."
      : status === "CANCELLED"
        ? (reservation.rejectionReason ??
          "The venue cancelled this reservation. Contact them if you have already paid.")
        : status === "CONFIRMED"
          ? "Your court time is confirmed. See you on court."
          : status === "EXPIRED"
            ? "If you have already paid, you can still ask us to keep the slot if it is free."
            : "Follow the steps below to keep your court time."
  return {
    title,
    description,
    steps: status === "AWAITING_PAYMENT" && !taken ? PAYMENT_STEPS : [],
    showPaidAction:
      !taken && (status === "AWAITING_PAYMENT" || status === "EXPIRED"),
    // After submission the form stays only for players who sent no proof yet.
    showProof:
      !taken &&
      (status === "AWAITING_PAYMENT" ||
        (status === "PAYMENT_SUBMITTED" && !hasProof)),
    contact: contact
      ? { name: contact.name, phone: contact.phone, email: contact.email }
      : null,
  }
}

/** What the receipt field shows: a new file first, then the saved receipt, then the upload box. */
export function receiptField({
  hasFile,
  hasReceipt,
}: {
  hasFile: boolean
  hasReceipt: boolean
}): "picked" | "attached" | "empty" {
  if (hasFile) return "picked"
  return hasReceipt ? "attached" : "empty"
}
