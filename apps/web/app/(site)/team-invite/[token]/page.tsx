import type { Metadata } from "next"
import { TeamInvitePage } from "@/components/site/team-invite/team-invite-page"

/** Raw invite tokens are 32 random bytes in base64url; reject anything else early. */
const TOKEN = /^[A-Za-z0-9_-]{16,128}$/

export const metadata: Metadata = {
  title: "Team invite",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
}

export default async function Page({
  params,
}: {
  params: Promise<{ token: string }>
}) {
  const { token } = await params
  return <TeamInvitePage token={TOKEN.test(token) ? token : null} />
}
