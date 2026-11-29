import { OnboardPage } from "@/components/site/onboarding/onboard-page"

/** Raw invite tokens are 32 random bytes in base64url; reject anything else early. */
const TOKEN = /^[A-Za-z0-9_-]{16,128}$/

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ invite?: string | string[] }>
}) {
  const { invite } = await searchParams
  const value = Array.isArray(invite) ? invite[0] : invite
  return <OnboardPage token={value && TOKEN.test(value) ? value : null} />
}
