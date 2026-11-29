"use client"

import { RiMailSendLine } from "@remixicon/react"
import Link from "next/link"

import { Button } from "@workspace/ui/components/button"

import { ResendVerificationButton } from "@/components/auth/resend-verification-button"
import { safeReturnTo } from "@/lib/auth/safe-return-to"

/**
 * Shown in the sign-up card once the account exists. The player is already
 * signed in, so Continue never blocks; verifying only matters when booking.
 */
function CheckInbox({
  email,
  returnTo,
}: {
  email: string
  returnTo?: string | null
}) {
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col items-center gap-4 text-center">
        <span
          aria-hidden="true"
          className="flex size-14 items-center justify-center rounded-full bg-muted"
        >
          <RiMailSendLine className="size-7" />
        </span>
        <h1 className="font-heading text-[32px] leading-[1.05] font-extrabold tracking-[-1px] text-balance">
          Check your inbox
        </h1>
        <p className="text-base leading-relaxed text-muted-foreground">
          We sent a verification link to{" "}
          <span className="font-semibold break-all text-foreground">
            {email}
          </span>
          . Open it to confirm your email before you reserve a court.
        </p>
      </div>
      <div className="flex flex-col gap-3">
        <Button
          asChild
          className="h-14 w-full rounded-full border-transparent bg-primary text-base font-bold text-primary-foreground shadow-none hover:border-transparent hover:bg-primary/90"
        >
          <Link href={safeReturnTo(returnTo) ?? "/dashboard"}>Continue</Link>
        </Button>
        <ResendVerificationButton email={email} returnTo={returnTo} />
      </div>
    </div>
  )
}

export { CheckInbox }
