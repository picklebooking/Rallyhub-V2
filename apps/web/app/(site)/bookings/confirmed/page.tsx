import { BookingConfirmedPage } from "@/components/site/booking/booking-confirmed-page"
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ ref?: string | string[] }>
}) {
  const { ref } = await searchParams
  return <BookingConfirmedPage reference={typeof ref === "string" ? ref : ""} />
}
