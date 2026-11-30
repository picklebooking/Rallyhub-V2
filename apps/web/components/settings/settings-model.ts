import type { VenueResponse, VenueStatus } from "@workspace/shared"

type StrengthItem = {
  key: string
  label: string
  /** null means the item cannot be measured yet (no backend). */
  done: boolean | null
}

type StrengthInputs = {
  venue: VenueResponse
  hasRates: boolean
  hasQr: boolean
}

const filled = (value: string | null): boolean => !!value?.trim()

function profileStrength({ venue, hasRates, hasQr }: StrengthInputs): {
  items: StrengthItem[]
  done: number
  total: number
} {
  const items: StrengthItem[] = [
    {
      key: "name",
      label: "Name and description",
      done: filled(venue.name) && filled(venue.description),
    },
    {
      key: "contact",
      label: "Address and contact",
      done:
        filled(venue.address) &&
        filled(venue.city) &&
        (filled(venue.phone) || filled(venue.email)),
    },
    { key: "rates", label: "Opening hours and rates", done: hasRates },
    { key: "payment", label: "Payment details", done: hasQr },
    { key: "photos", label: "Add at least 3 photos", done: null },
  ]
  const measurable = items.filter((item) => item.done !== null)
  return {
    items,
    done: measurable.filter((item) => item.done).length,
    total: measurable.length,
  }
}

function publicVenuePath(slug: string): string {
  return `/venues/${slug}`
}

function statusTone(status: VenueStatus): "ok" | "warn" | "neutral" {
  if (status === "ACTIVE") return "ok"
  if (status === "PENDING") return "warn"
  return "neutral"
}

const statusLabel: Record<VenueStatus, string> = {
  ACTIVE: "Live",
  PENDING: "Pending",
  SUSPENDED: "Suspended",
  INACTIVE: "Inactive",
}

export { profileStrength, publicVenuePath, statusLabel, statusTone }
export type { StrengthItem }
