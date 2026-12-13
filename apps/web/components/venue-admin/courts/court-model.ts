import type {
  CourtResponse,
  CourtStatus,
  VenuePaymentSettingsResponse,
} from "@workspace/shared"

import { formatPesoCents, rateToCents } from "@/lib/onboarding/pricing"

type ChipTone = "ok" | "warn" | "neutral"

const STATUS_LABEL: Record<CourtStatus, string> = {
  ACTIVE: "Active",
  MAINTENANCE: "Maintenance",
  INACTIVE: "Inactive",
}

const STATUS_TONE: Record<CourtStatus, ChipTone> = {
  ACTIVE: "ok",
  MAINTENANCE: "warn",
  INACTIVE: "neutral",
}

type CourtCounts = {
  total: number
  bookable: number
  maintenance: number
  maintenanceNames: string[]
}

function countCourts(courts: CourtResponse[]): CourtCounts {
  const maintenance = courts.filter((c) => c.status === "MAINTENANCE")
  return {
    total: courts.length,
    bookable: courts.filter((c) => c.status === "ACTIVE").length,
    maintenance: maintenance.length,
    maintenanceNames: maintenance.map((c) => c.name),
  }
}

function formatRate(value: string | null | undefined): string | null {
  if (!value) return null
  const cents = rateToCents(value)
  return cents === null ? null : formatPesoCents(cents)
}

type Rates = { hourlyRate: string | null; eveningRate: string | null }

/** "₱900 off-peak · ₱1,200 peak", or a dash when no rate is set. */
function rateLine(rates: Partial<Rates> | undefined): string {
  const base = formatRate(rates?.hourlyRate)
  if (!base) return "—"
  const evening = formatRate(rates?.eveningRate)
  return evening ? `${base} off-peak · ${evening} peak` : base
}

function venueRateLabel(
  settings: VenuePaymentSettingsResponse | undefined
): string {
  return rateLine(settings)
}

/** A premium court's own rate. */
function courtRateLabel(court: Rates): string {
  return rateLine(court)
}

/** "Indoor · Premium", for the line under a court's name. */
function courtTypeLabel(
  court: Pick<CourtResponse, "placement" | "isPremium">
): string {
  const placement =
    court.placement === "INDOOR"
      ? "Indoor"
      : court.placement === "OUTDOOR"
        ? "Outdoor"
        : null
  return (
    [placement, court.isPremium ? "Premium" : null]
      .filter(Boolean)
      .join(" · ") || "Standard"
  )
}

export {
  STATUS_LABEL,
  STATUS_TONE,
  countCourts,
  courtRateLabel,
  courtTypeLabel,
  venueRateLabel,
}
export type { CourtCounts }
