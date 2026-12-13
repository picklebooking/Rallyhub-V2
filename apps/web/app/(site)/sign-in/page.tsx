import type { Metadata } from "next"
import { SignInPage } from "@/components/site/auth/sign-in-page"
import { safeReturnTo } from "@/lib/auth/safe-return-to"
export const metadata: Metadata = {
  robots: { index: false, follow: false },
}

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ returnTo?: string }>
}) {
  const { returnTo } = await searchParams
  return <SignInPage returnTo={safeReturnTo(returnTo)} />
}
