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

/** Venue-level rate line ("₱900 off-peak · ₱1,200 peak"); never per court. */
function venueRateLabel(
  settings: VenuePaymentSettingsResponse | undefined
): string {
  const base = formatRate(settings?.hourlyRate)
  if (!base) return "—"
  const evening = formatRate(settings?.eveningRate)
  return evening ? `${base} off-peak · ${evening} peak` : base
}

export { STATUS_LABEL, STATUS_TONE, countCourts, venueRateLabel }
export type { CourtCounts }
