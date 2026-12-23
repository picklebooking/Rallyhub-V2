import type { PublicEquipmentItem } from "@workspace/shared"
import type { EquipmentCart, EquipmentStockStatus } from "./equipment-cart.ts"

type ResumeNotice = { kind: "failed" } | { kind: "restored"; dropped: string[] }

/** Saved rentals that can no longer be met in full, once stock for the window is known. */
function shortRentals(
  saved: EquipmentCart,
  catalog: readonly Pick<PublicEquipmentItem, "id" | "name" | "available">[],
  status: EquipmentStockStatus
): string[] {
  if (status !== "ready") return []
  const short = catalog
    .filter((item) => (saved[item.id] ?? 0) > item.available)
    .map((item) =>
      item.available > 0
        ? `${item.name} (${item.available} of ${saved[item.id]} left)`
        : `${item.name} (none left)`
    )
  const offered = new Set(catalog.map((item) => item.id))
  return Object.keys(saved).some((id) => !offered.has(id))
    ? [...short, "some rentals are no longer offered"]
    : short
}

/** What the player reads when their picks come back after sign-in or verification. */
function resumeNoticeText(
  notice: ResumeNotice,
  short: readonly string[]
): string {
  if (notice.kind === "failed")
    return "Couldn't restore your selection. Check availability and select your times again."
  const { dropped } = notice
  if (!dropped.length && !short.length)
    return "Your selection is ready. Review it, then reserve."
  return [
    dropped.length ? `No longer available: ${dropped.join("; ")}.` : "",
    short.length ? `Your rentals changed: ${short.join("; ")}.` : "",
    "Your other selections were kept.",
  ]
    .filter(Boolean)
    .join(" ")
}

export { resumeNoticeText, shortRentals }
export type { ResumeNotice }
