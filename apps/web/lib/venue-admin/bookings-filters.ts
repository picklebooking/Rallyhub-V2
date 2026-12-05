import type {
  ExportVenueReservationsQuery,
  ListVenueReservationsQuery,
  ReservationStatus,
} from "@workspace/shared"

type BookingsFilters = {
  status: ReservationStatus | "ALL"
  /** Empty means every court. */
  courtId: string
  from: string
  to: string
  q: string
  page: number
}

const PAGE_SIZE = 25
const EMPTY_FILTERS: BookingsFilters = {
  status: "ALL",
  courtId: "",
  from: "",
  to: "",
  q: "",
  page: 1,
}

const STATUS_LABELS: Record<ReservationStatus, string> = {
  AWAITING_PAYMENT: "Awaiting payment",
  PAYMENT_SUBMITTED: "Payment submitted",
  CONFIRMED: "Confirmed",
  CANCELLED: "Cancelled",
  EXPIRED: "Expired",
}

/** Only send what the user actually set; always page explicitly. */
function toQuery(filters: BookingsFilters): ListVenueReservationsQuery {
  const q = filters.q.trim()
  return {
    ...(filters.status !== "ALL" ? { status: filters.status } : {}),
    ...(filters.courtId ? { courtId: filters.courtId } : {}),
    ...(filters.from ? { from: filters.from } : {}),
    ...(filters.to ? { to: filters.to } : {}),
    ...(q ? { q } : {}),
    page: filters.page,
    pageSize: PAGE_SIZE,
  }
}

/** The list query without paging: an export covers every page of the current filters. */
function toExportQuery(filters: BookingsFilters): ExportVenueReservationsQuery {
  const query = toQuery(filters)
  delete query.page
  delete query.pageSize
  return query
}

/** Any filter change goes back to the first page. */
function applyFilterPatch(
  filters: BookingsFilters,
  patch: Partial<BookingsFilters>
): BookingsFilters {
  return { ...filters, ...patch, page: 1 }
}

function hasActiveFilters(filters: BookingsFilters): boolean {
  return (
    filters.status !== "ALL" ||
    filters.courtId !== "" ||
    filters.from !== "" ||
    filters.to !== "" ||
    filters.q.trim() !== ""
  )
}

function totalPages(total: number, pageSize: number): number {
  return Math.max(1, Math.ceil(total / Math.max(1, pageSize)))
}

/** "26 to 50 of 63", or "0 results". */
function rangeLabel(total: number, page: number, pageSize: number): string {
  if (total === 0) return "0 results"
  const first = (page - 1) * pageSize + 1
  const last = Math.min(total, page * pageSize)
  return `${first} to ${last} of ${total}`
}

/** A date range is invalid when it ends before it starts. */
function rangeError(from: string, to: string): string | null {
  return from && to && from > to ? "The end date is before the start date." : null
}

export {
  EMPTY_FILTERS,
  applyFilterPatch,
  PAGE_SIZE,
  STATUS_LABELS,
  hasActiveFilters,
  rangeError,
  rangeLabel,
  toExportQuery,
  toQuery,
  totalPages,
}
export type { BookingsFilters }
