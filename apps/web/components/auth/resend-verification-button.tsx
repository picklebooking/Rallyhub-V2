"use client"

import { useEffect, useState } from "react"

import { Button } from "@workspace/ui/components/button"

import { authClient } from "@/lib/auth/auth-client"
import {
  RESEND_COOLDOWN_SECONDS,
  verificationCallbackURL,
} from "@/lib/auth/email-verification"

/** Sends a fresh verification email, with a short cooldown between sends. */
function ResendVerificationButton({
  email,
  returnTo,
}: {
  email: string
  returnTo?: string | null
}) {
  const [pending, setPending] = useState(false)
  const [cooldown, setCooldown] = useState(0)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (cooldown <= 0) return
    const timer = setTimeout(() => setCooldown((value) => value - 1), 1000)
    return () => clearTimeout(timer)
  }, [cooldown])

  async function resend() {
    setPending(true)
    setError(null)
    const result = await authClient.sendVerificationEmail({
      email,
      callbackURL: verificationCallbackURL(returnTo),
    })
    setPending(false)
    if (result.error) {
      setError(
        result.error.message ?? "We couldn't send the email. Try again soon."
      )
      return
    }
    setCooldown(RESEND_COOLDOWN_SECONDS)
  }

  return (
    <div className="flex flex-col gap-2">
      <Button
        className="h-14 w-full rounded-full text-base font-semibold min-[860px]:h-[54px]"
        disabled={cooldown > 0}
        isLoading={pending}
        onClick={resend}
        type="button"
        variant="outline"
      >
        {pending
          ? "Sending…"
          : cooldown > 0
            ? `Email sent. Resend in ${cooldown}s`
            : "Resend verification email"}
      </Button>
      <p aria-live="polite" className="text-sm text-destructive" role="status">
        {error}
      </p>
    </div>
  )
}

export { ResendVerificationButton }
