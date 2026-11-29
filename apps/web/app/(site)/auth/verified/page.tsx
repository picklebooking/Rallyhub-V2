import { EmailVerifiedPage } from "@/components/site/auth/email-verified-page"
import { safeReturnTo } from "@/lib/auth/safe-return-to"

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{
    error?: string | string[]
    returnTo?: string | string[]
  }>
}) {
  const { error, returnTo } = await searchParams
  const first = (value?: string | string[]) =>
    Array.isArray(value) ? value[0] : value
  return (
    <EmailVerifiedPage
      continueHref={safeReturnTo(first(returnTo)) ?? "/venues"}
      error={first(error)}
    />
  )
}
