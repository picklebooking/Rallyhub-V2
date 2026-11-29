import { SignUpPage } from "@/components/site/auth/sign-up-page"
import { safeReturnTo } from "@/lib/auth/safe-return-to"
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ role?: string; returnTo?: string }>
}) {
  const { role, returnTo } = await searchParams
  return (
    <SignUpPage
      initialRole={role === "venue" ? "venue" : "player"}
      returnTo={safeReturnTo(returnTo)}
    />
  )
}
