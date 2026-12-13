import { Ellipsis } from "lucide-react"

import { Button } from "@workspace/ui/components/button"
import { Checkbox } from "@workspace/ui/components/checkbox"
import { Skeleton } from "@workspace/ui/components/skeleton"

import {
  courtLabel,
  formatBookingWhen,
  isActionable,
  paymentChip,
  statusChip,
} from "@/components/venue-admin/bookings/booking-view"
import type { AdminReservation } from "@/components/venue-admin/reservation-review-dialog"
import {
  AvatarInitials,
  StatusChip,
  TD_CLASS,
  TH_CLASS,
  TR_CLASS,
} from "@/components/venue-admin/ui"
import { formatPrice } from "@/lib/booking/money"
import {
  manualPaymentChip,
  playerDisplayName,
} from "@/lib/venue-admin/manual-booking-view"

const COLUMNS = [
  "Player",
  "Court",
  "Date and time",
  "Type",
  "Amount",
  "Payment",
  "Status",
] as const

type BookingsTableProps = {
  reservations: AdminReservation[]
  today: string | undefined
  isLoading: boolean
  emptyMessage: string
  onOpen: (reservation: AdminReservation) => void
}

function BookingRow({
  reservation,
  today,
  onOpen,
}: {
  reservation: AdminReservation
  today: string | undefined
  onOpen: (reservation: AdminReservation) => void
}): React.JSX.Element {
  const name = playerDisplayName(reservation.player)
  const isManual = reservation.source === "MANUAL"
  const payment =
    isManual && reservation.status === "CONFIRMED"
      ? manualPaymentChip(reservation.isPaid, reservation.isVenueHosted)
      : isManual
        ? null
        : paymentChip(reservation.status)
  const status = statusChip(reservation.status)
  return (
    <tr className={TR_CLASS}>
      <td className={TD_CLASS}>
        <Checkbox aria-disabled="true" aria-label="Select booking" disabled />
      </td>
      <td className={TD_CLASS}>
        <div className="flex min-w-0 items-center gap-2.5">
          <AvatarInitials name={name} />
          <div className="min-w-0">
            <b className="block leading-tight font-semibold">{name}</b>
            <span className="text-[12.5px] text-muted-foreground">
              {reservation.reference}
            </span>
          </div>
        </div>
      </td>
      <td className={TD_CLASS}>{courtLabel(reservation)}</td>
      <td className={`${TD_CLASS} font-medium whitespace-nowrap`}>
        {formatBookingWhen(reservation, today)}
      </td>
      <td className={TD_CLASS}>
        {reservation.isVenueHosted
          ? "Venue game"
          : isManual
            ? "Manual"
            : reservation.openPlay
              ? "Open Play"
              : "Player"}
      </td>
      <td className={`${TD_CLASS} text-right tabular-nums`}>
        {formatPrice(reservation.total)}
      </td>
      <td className={TD_CLASS}>
        {payment ? (
          <StatusChip tone={payment.tone}>{payment.label}</StatusChip>
        ) : (
          <span className="text-muted-foreground">—</span>
        )}
      </td>
      <td className={TD_CLASS}>
        <StatusChip tone={status.tone}>{status.label}</StatusChip>
      </td>
      <td className={TD_CLASS}>
        {isActionable(reservation.status) ? (
          <Button
            className="h-[30px] rounded-[7px] px-2.5 text-xs font-medium"
            onClick={() => onOpen(reservation)}
            type="button"
            variant="outline"
          >
            Review
          </Button>
        ) : (
          <Button
            aria-label={`View booking ${reservation.reference}`}
            className="size-7 rounded-lg border-0 shadow-none"
            onClick={() => onOpen(reservation)}
            size="icon-sm"
            type="button"
            variant="ghost"
          >
            <Ellipsis className="size-[15px]" />
          </Button>
        )}
      </td>
    </tr>
  )
}

function BookingsTable({
  reservations,
  today,
  isLoading,
  emptyMessage,
  onOpen,
}: BookingsTableProps): React.JSX.Element {
  return (
    <table className="w-full min-w-[980px] border-collapse">
      <thead>
        <tr>
          <th className={`${TH_CLASS} w-11`}>
            <Checkbox aria-disabled="true" aria-label="Select all" disabled />
          </th>
          {COLUMNS.map((column) => (
            <th
              className={`${TH_CLASS} ${column === "Amount" ? "text-right" : ""}`}
              key={column}
            >
              {column}
            </th>
          ))}
          <th className={`${TH_CLASS} w-12`}>
            <span className="sr-only">Action</span>
          </th>
        </tr>
      </thead>
      <tbody>
        {isLoading ? (
          Array.from({ length: 5 }, (_, i) => (
            <tr className={TR_CLASS} key={i}>
              <td className={TD_CLASS} colSpan={9}>
                <Skeleton className="h-8 w-full" />
              </td>
            </tr>
          ))
        ) : reservations.length === 0 ? (
          <tr>
            <td
              className={`${TD_CLASS} border-b-0 py-10 text-center text-muted-foreground`}
              colSpan={9}
            >
              {emptyMessage}
            </td>
          </tr>
        ) : (
          reservations.map((reservation) => (
            <BookingRow
              key={reservation.id}
              onOpen={onOpen}
              reservation={reservation}
              today={today}
            />
          ))
        )}
      </tbody>
    </table>
  )
}

export { BookingsTable }
