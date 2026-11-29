"use client"

import Link from "next/link"
import { useState } from "react"

import { AuthForm } from "@/components/auth/auth-form"
import { CheckInbox } from "@/components/site/auth/check-inbox"
import { RolePicker, type AuthRole } from "@/components/site/auth/role-picker"
import { RallyHubLogo } from "@/components/site/shell/logo"

type SignUpPageProps = { initialRole: AuthRole; returnTo?: string | null }

function SignUpPage({ initialRole, returnTo }: SignUpPageProps) {
  const [role, setRole] = useState<AuthRole>(initialRole)
  const [registeredEmail, setRegisteredEmail] = useState<string | null>(null)

  return (
    <div className="relative flex min-h-svh flex-col items-center overflow-hidden bg-muted px-4 pt-8 pb-16 text-foreground">
      <svg
        aria-hidden="true"
        className="absolute bottom-20 -left-[70px]"
        height="260"
        viewBox="0 0 200 200"
        width="260"
      >
        <circle
          className="fill-ball stroke-ball-foreground"
          cx="100"
          cy="100"
          r="92"
          strokeWidth="4"
        />
        <g className="fill-ball-foreground">
          <circle cx="70" cy="62" r="9" />
          <circle cx="112" cy="50" r="9" />
          <circle cx="140" cy="92" r="9" />
          <circle cx="96" cy="98" r="9" />
          <circle cx="56" cy="108" r="8" />
          <circle cx="120" cy="140" r="8" />
        </g>
      </svg>
      <div
        aria-hidden="true"
        className="absolute top-[120px] -right-[120px] size-[360px] rounded-full bg-ball"
      />

      <Link
        className="relative rounded-md outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
        href="/"
      >
        <RallyHubLogo />
      </Link>

      <main className="relative mt-10 flex w-full max-w-[520px] flex-col gap-[22px] rounded-[32px] bg-card p-6 shadow-[0_24px_60px] shadow-ink/12 sm:p-10">
        {registeredEmail ? (
          <CheckInbox email={registeredEmail} returnTo={returnTo} />
        ) : (
          <>
            <div className="flex flex-col gap-2 text-center">
              <h1 className="font-heading text-[38px] font-extrabold tracking-[-1px]">
                Join RallyHub
              </h1>
              <p className="text-base text-muted-foreground">
                Free to join. Book your first court in a minute.
              </p>
            </div>
            <div className="flex flex-col gap-2.5">
              <RolePicker onChange={setRole} value={role} />
              {role === "venue" ? (
                <p className="text-[13px] text-muted-foreground" role="status">
                  Venue setup isn&apos;t open yet — you&apos;ll start with a
                  player account.
                </p>
              ) : null}
            </div>
            <AuthForm
              mode="sign-up"
              onSignedUp={setRegisteredEmail}
              returnTo={returnTo}
              submitLabel="Create account"
            />
            <p className="text-center text-[15px] text-muted-foreground">
              Already have an account?{" "}
              <Link
                className="rounded-sm font-bold text-primary outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
                href={
                  returnTo
                    ? `/sign-in?returnTo=${encodeURIComponent(returnTo)}`
                    : "/sign-in"
                }
              >
                Sign in
              </Link>
            </p>
          </>
        )}
      </main>
    </div>
  )
}

export { SignUpPage }
