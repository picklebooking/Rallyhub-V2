import { AuthErrorPage } from "@/components/site/auth/auth-error-page"

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ error?: string | string[] }>
}) {
  const { error } = await searchParams
  return <AuthErrorPage code={Array.isArray(error) ? error[0] : error} />
}
