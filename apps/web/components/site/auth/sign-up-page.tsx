"use client"

import Link from "next/link"
import { useState } from "react"

import { AuthForm } from "@/components/auth/auth-form"
import { RolePicker, type AuthRole } from "@/components/site/auth/role-picker"
import { RallyHubLogo } from "@/components/site/shell/logo"

type SignUpPageProps = { initialRole: AuthRole }

function SignUpPage({ initialRole }: SignUpPageProps) {
  const [role, setRole] = useState<AuthRole>(initialRole)

  return (
    <div className="bg-muted text-foreground relative flex min-h-svh flex-col items-center overflow-hidden px-4 pt-8 pb-16">
      <svg
        aria-hidden="true"
        className="absolute bottom-20 -left-[70px]"
        height="260"
        viewBox="0 0 200 200"
        width="260"
      >
        <circle className="fill-ball stroke-ball-foreground" cx="100" cy="100" r="92" strokeWidth="4" />
        <g className="fill-ball-foreground">
          <circle cx="70" cy="62" r="9" />
          <circle cx="112" cy="50" r="9" />
          <circle cx="140" cy="92" r="9" />
          <circle cx="96" cy="98" r="9" />
          <circle cx="56" cy="108" r="8" />
          <circle cx="120" cy="140" r="8" />
        </g>
      </svg>
      <div aria-hidden="true" className="bg-coral absolute top-[120px] -right-[120px] size-[360px] rounded-full" />

      <Link className="relative rounded-md outline-none focus-visible:ring-3 focus-visible:ring-ring/50" href="/">
        <RallyHubLogo />
      </Link>

      <main className="bg-card shadow-ink/12 relative mt-10 flex w-full max-w-[520px] flex-col gap-[22px] rounded-[32px] p-6 shadow-[0_24px_60px] sm:p-10">
        <div className="flex flex-col gap-2 text-center">
          <h1 className="font-heading text-[38px] font-extrabold tracking-[-1px]">Join RallyHub</h1>
          <p className="text-muted-foreground text-base">Free to join. Book your first court in a minute.</p>
        </div>
        <div className="flex flex-col gap-2.5">
          <RolePicker onChange={setRole} value={role} />
          {role === "venue" ? (
            <p className="text-muted-foreground text-[13px]" role="status">
              You&apos;ll set up your venue from your dashboard.
            </p>
          ) : null}
        </div>
        <AuthForm
          mode="sign-up"
          submitLabel={role === "venue" ? "Create venue account" : "Create account"}
        />
        <p className="text-muted-foreground text-center text-[15px]">
          Already have an account?{" "}
          <Link className="text-primary rounded-sm font-bold outline-none focus-visible:ring-3 focus-visible:ring-ring/50" href="/sign-in">
            Sign in
          </Link>
        </p>
      </main>
    </div>
  )
}

export { SignUpPage }
