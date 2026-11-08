import { SignUpPage } from "@/components/site/auth/sign-up-page"

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ role?: string }>
}) {
  const { role } = await searchParams
  return <SignUpPage initialRole={role === "venue" ? "venue" : "player"} />
}
