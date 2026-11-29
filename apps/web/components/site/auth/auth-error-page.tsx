import { RiErrorWarningLine } from "@remixicon/react"
import Link from "next/link"

import { Button } from "@workspace/ui/components/button"
import { AuthStatusPage } from "@/components/site/auth/auth-status-page"
import { describeAuthError } from "@/lib/auth/auth-error"

/** Where Better Auth lands users when sign-in fails (`onAPIError.errorURL`). */
function AuthErrorPage({ code }: { code?: string | null }) {
  const copy = describeAuthError(code)

  return (
    <AuthStatusPage
      description={copy.description}
      icon={<RiErrorWarningLine className="size-7" />}
      title={copy.title}
    >
      <Button
        asChild
        className="h-14 w-full rounded-full border-transparent bg-primary text-base font-bold text-primary-foreground shadow-none hover:border-transparent hover:bg-primary/90 min-[860px]:h-[54px]"
      >
        <Link href={copy.action.href}>{copy.action.label}</Link>
      </Button>
      <Button
        asChild
        className="h-14 w-full rounded-full text-base font-semibold min-[860px]:h-[54px]"
        variant="ghost"
      >
        <Link href="/">Go to RallyHub</Link>
      </Button>
    </AuthStatusPage>
  )
}

export { AuthErrorPage }
