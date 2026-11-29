import { VerifyEmailGate } from "@/components/site/auth/verify-email-gate"
import { safeReturnTo } from "@/lib/auth/safe-return-to"

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ returnTo?: string | string[] }>
}) {
  const { returnTo } = await searchParams
  return (
    <VerifyEmailGate
      backHref={safeReturnTo(Array.isArray(returnTo) ? returnTo[0] : returnTo)}
    />
  )
}
