import { RiCheckLine, RiMailCloseLine } from "@remixicon/react"
import Link from "next/link"

import { Button } from "@workspace/ui/components/button"
import { AuthStatusPage } from "@/components/site/auth/auth-status-page"
import { isVerificationFailure } from "@/lib/auth/auth-error"

const PRIMARY =
  "h-14 w-full rounded-full border-transparent bg-primary text-base font-bold text-primary-foreground shadow-none hover:border-transparent hover:bg-primary/90 min-[860px]:h-[54px]"
const SECONDARY =
  "h-14 w-full rounded-full text-base font-semibold min-[860px]:h-[54px]"

/**
 * Landing for the email verification callback. Better Auth appends `?error=`
 * when the link is invalid or expired, so one route covers both outcomes.
 */
function EmailVerifiedPage({
  error,
  continueHref,
}: {
  error?: string | null
  /** Already validated by the route (safeReturnTo). */
  continueHref: string
}) {
  if (isVerificationFailure(error)) {
    return (
      <AuthStatusPage
        description="This verification link is invalid or has expired. Sign in and we'll send you a new one."
        icon={<RiMailCloseLine className="size-7" />}
        title="That link didn't work"
      >
        <Button asChild className={PRIMARY}>
          <Link href="/sign-in">Sign in</Link>
        </Button>
        <Button asChild className={SECONDARY} variant="ghost">
          <Link href="/">Go to RallyHub</Link>
        </Button>
      </AuthStatusPage>
    )
  }

  return (
    <AuthStatusPage
      description="Your email is confirmed and you're signed in. You can book courts and join games now."
      icon={<RiCheckLine className="size-7" />}
      title="You're verified"
    >
      <Button asChild className={PRIMARY}>
        <Link href={continueHref}>Continue</Link>
      </Button>
    </AuthStatusPage>
  )
}

export { EmailVerifiedPage }
