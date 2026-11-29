"use client"

import { RiMailLine } from "@remixicon/react"
import Link from "next/link"

import { Button } from "@workspace/ui/components/button"

import { ResendVerificationButton } from "@/components/auth/resend-verification-button"
import { AuthStatusPage } from "@/components/site/auth/auth-status-page"
import { authClient } from "@/lib/auth/auth-client"

const PRIMARY =
  "h-14 w-full rounded-full border-transparent bg-primary text-base font-bold text-primary-foreground shadow-none hover:border-transparent hover:bg-primary/90 min-[860px]:h-[54px]"
const SECONDARY =
  "h-14 w-full rounded-full text-base font-semibold min-[860px]:h-[54px]"

/**
 * Shown when a reservation is refused with EMAIL_NOT_VERIFIED. The selected
 * slots stay in session storage, so `backHref` (already validated by the
 * route) resumes the booking.
 */
function VerifyEmailGate({ backHref }: { backHref: string | null }) {
  const session = authClient.useSession()
  const user = session.data?.user

  if (session.isPending) {
    return (
      <AuthStatusPage
        description="One moment while we check your account."
        icon={<RiMailLine className="size-7" />}
        title="Checking your email"
      >
        {null}
      </AuthStatusPage>
    )
  }

  if (!user) {
    return (
      <AuthStatusPage
        description="Sign in to continue your booking. We'll pick up where you left off."
        icon={<RiMailLine className="size-7" />}
        title="Sign in first"
      >
        <Button asChild className={PRIMARY}>
          <Link
            href={
              backHref
                ? `/sign-in?returnTo=${encodeURIComponent(backHref)}`
                : "/sign-in"
            }
          >
            Sign in
          </Link>
        </Button>
      </AuthStatusPage>
    )
  }

  if (user.emailVerified) {
    return (
      <AuthStatusPage
        description="Your email is already verified. Head back and reserve your slots."
        icon={<RiMailLine className="size-7" />}
        title="You're all set"
      >
        <Button asChild className={PRIMARY}>
          <Link href={backHref ?? "/venues"}>Back to your booking</Link>
        </Button>
      </AuthStatusPage>
    )
  }

  return (
    <AuthStatusPage
      description={`Before you can reserve a court, confirm ${user.email}. Open the link we emailed you, then come back. Your selected slots are saved.`}
      icon={<RiMailLine className="size-7" />}
      title="Verify your email first"
    >
      <ResendVerificationButton email={user.email} returnTo={backHref} />
      {backHref ? (
        <Button asChild className={SECONDARY} variant="ghost">
          <Link href={backHref}>Back to your booking</Link>
        </Button>
      ) : null}
    </AuthStatusPage>
  )
}

export { VerifyEmailGate }
