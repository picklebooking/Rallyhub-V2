export function buildConfirmationHref(args: {
  slug: string
  date: string
  slots: string[]
}): string {
  const params = new URLSearchParams()
  params.set("venue", args.slug)
  params.set("date", args.date)
  for (const slot of args.slots) params.append("slot", slot)
  return `/bookings/confirmed?${params.toString()}`
}
