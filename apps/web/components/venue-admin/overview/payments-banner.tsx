"use client"

import { useState } from "react"
import Link from "next/link"
import { CreditCardIcon, XIcon } from "lucide-react"

import { Button } from "@workspace/ui/components/button"

import { BTN } from "@/components/venue-admin/overview/button-styles"
import { Banner } from "@/components/venue-admin/ui"
import { formatWait } from "@/lib/venue-admin/dashboard-view"

/** Strip shown while payment proofs wait for review. Dismiss is per visit. */
function PaymentsBanner({
  count,
  oldestMinutes,
  href,
}: {
  count: number
  oldestMinutes: number | null
  href: string
}): React.JSX.Element | null {
  const [dismissed, setDismissed] = useState(false)
  if (count === 0 || dismissed) return null
  return (
    <Banner
      actions={
        <>
          <Button asChild className={BTN}>
            <Link href={href}>Review payments</Link>
          </Button>
          <Button
            aria-label="Dismiss"
            className="size-9 rounded-lg border-0 bg-transparent shadow-none hover:bg-card/60"
            onClick={() => setDismissed(true)}
            size="icon"
            type="button"
            variant="ghost"
          >
            <XIcon aria-hidden="true" />
          </Button>
        </>
      }
      description={
        <>
          Players who paid by QR are holding their slot until you confirm.
          {oldestMinutes !== null
            ? ` Oldest was uploaded ${formatWait(oldestMinutes)} ago.`
            : ""}
        </>
      }
      icon={<CreditCardIcon />}
      title={`${count} payment ${count === 1 ? "proof is" : "proofs are"} waiting for review`}
    />
  )
}

export { PaymentsBanner }
