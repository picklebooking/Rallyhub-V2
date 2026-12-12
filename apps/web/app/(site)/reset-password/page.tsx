import type { Metadata } from "next"
import { ResetPasswordPage } from "@/components/site/auth/reset-password-page"

export const metadata: Metadata = {
  title: "Reset password",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
}

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{
    token?: string | string[]
    error?: string | string[]
  }>
}) {
  const { token, error } = await searchParams
  const value = typeof token === "string" && token.trim() ? token : undefined
  return (
    <ResetPasswordPage
      key={`${value ?? "invalid"}|${error !== undefined}`}
      token={value}
      invalid={error !== undefined || !value}
    />
  )
}
