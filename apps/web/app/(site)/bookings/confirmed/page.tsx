import { BookingConfirmedPage } from "@/components/site/booking/booking-confirmed-page"
import { parseBookingConfirmation } from "@/lib/booking/confirmation"
import { SAMPLE_VENUES } from "@/lib/venues/sample-venues"

type SearchParams = Record<string, string | string[] | undefined>

export default async function Page({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const sp = await searchParams
  const params = new URLSearchParams()
  for (const [key, value] of Object.entries(sp)) {
    if (Array.isArray(value)) value.forEach((v) => params.append(key, v))
    else if (value !== undefined) params.set(key, value)
  }
  const result = parseBookingConfirmation(
    params,
    SAMPLE_VENUES.map((v) => v.id)
  )
  return <BookingConfirmedPage result={result} />
}
