import type { Metadata } from "next"
import { AuthErrorPage } from "@/components/site/auth/auth-error-page"

export const metadata: Metadata = {
  robots: { index: false, follow: false },
}

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ error?: string | string[] }>
}) {
  const { error } = await searchParams
  return <AuthErrorPage code={Array.isArray(error) ? error[0] : error} />
}
