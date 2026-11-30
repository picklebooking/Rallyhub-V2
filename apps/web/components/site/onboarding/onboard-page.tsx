"use client"

import { RiErrorWarningLine, RiStore2Line } from "@remixicon/react"
import Link from "next/link"

import { Button } from "@workspace/ui/components/button"

import { OnboardForm } from "@/components/site/onboarding/onboard-form"
import { AuthStatusPage } from "@/components/site/auth/auth-status-page"
import { useInvitePreview } from "@/hooks/owner-invites/use-owner-invite"
import { OwnerInviteApiError } from "@/lib/api/owner-invites"
import { authClient } from "@/lib/auth/auth-client"
import { inviteProblem } from "@/lib/onboarding/invite-errors"

const PRIMARY =
  "h-14 w-full rounded-full border-transparent bg-primary text-base font-bold text-primary-foreground shadow-none hover:border-transparent hover:bg-primary/90 min-[860px]:h-[54px]"
const SECONDARY =
  "h-14 w-full rounded-full text-base font-semibold min-[860px]:h-[54px]"

/** `token` is null when the link has no usable `invite` parameter. */
function OnboardPage({ token }: { token: string | null }) {
  const session = authClient.useSession()
  const preview = useInvitePreview(token)
  const store = <RiStore2Line className="size-7" />
  const warning = <RiErrorWarningLine className="size-7" />

  if (!token) {
    const problem = inviteProblem("INVITE_INVALID")
    return (
      <AuthStatusPage
        description={problem.description}
        icon={warning}
        title={problem.title}
      >
        <Button asChild className={SECONDARY} variant="ghost">
          <Link href="/">Go to RallyHub</Link>
        </Button>
      </AuthStatusPage>
    )
  }

  if (preview.isPending || session.isPending) {
    return (
      <AuthStatusPage
        description="One moment while we check your invite."
        icon={store}
        title="Checking your invite"
      >
        {null}
      </AuthStatusPage>
    )
  }

  if (preview.isError) {
    const code =
      preview.error instanceof OwnerInviteApiError ? preview.error.code : null
    const problem = inviteProblem(code)
    return (
      <AuthStatusPage
        description={problem.description}
        icon={warning}
        title={problem.title}
      >
        {problem.recoverable ? (
          <Button className={PRIMARY} onClick={() => preview.refetch()}>
            Try again
          </Button>
        ) : null}
        <Button asChild className={SECONDARY} variant="ghost">
          <Link href="/">Go to RallyHub</Link>
        </Button>
      </AuthStatusPage>
    )
  }

  if (!session.data) {
    const returnTo = encodeURIComponent(`/onboard?invite=${token}`)
    return (
      <AuthStatusPage
        description={
          preview.data.emailLocked
            ? "This invite was issued to a specific email address. Sign in or create an account with that address to continue."
            : "Sign in or create an account to set up your venue."
        }
        icon={store}
        title="You're invited to list your venue"
      >
        <Button asChild className={PRIMARY}>
          <Link href={`/sign-up?returnTo=${returnTo}`}>Create an account</Link>
        </Button>
        <Button asChild className={SECONDARY} variant="outline">
          <Link href={`/sign-in?returnTo=${returnTo}`}>Sign in</Link>
        </Button>
      </AuthStatusPage>
    )
  }

  return (
    <AuthStatusPage
      description="Tell us about your business and first venue. You can change the details later, and the venue goes public once courts, rates and a payment QR are set."
      icon={store}
      title="Set up your venue"
    >
      <OnboardForm token={token} />
    </AuthStatusPage>
  )
}

export { OnboardPage }
