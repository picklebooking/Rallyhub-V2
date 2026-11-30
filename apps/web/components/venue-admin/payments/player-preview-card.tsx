"use client"

import { QrCode } from "lucide-react"

import { Button } from "@workspace/ui/components/button"
import { Skeleton } from "@workspace/ui/components/skeleton"

import { BTN } from "@/components/venue-admin/payments/button-styles"
import {
  SectionBody,
  SectionCard,
  SectionHeader,
} from "@/components/venue-admin/ui"
import { usePaymentSettings } from "@/hooks/venue-admin/use-venue-admin"
import { formatPrice } from "@/lib/booking/money"

/** Preview of the checkout payment step, using the venue's real QR and hourly rate. */
function PlayerPreviewCard({ venueId }: { venueId: string }): React.JSX.Element {
  const settings = usePaymentSettings(venueId)
  const rate = settings.data?.hourlyRate
  const amount = rate ? formatPrice(rate) : "—"
  const qrUrl = settings.data?.qrUrl ?? null
  return (
    <SectionCard aria-labelledby="pr-h">
      <SectionHeader id="pr-h" title="What players see" />
      <SectionBody className="flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <span className="text-muted-foreground">Sample booking · 1 hour</span>
          <b className="font-semibold tabular-nums">{amount}</b>
        </div>
        <div className="flex flex-col items-center gap-2 rounded-xl border-[1.5px] border-dashed border-border bg-surface-2 p-[18px] text-center">
          {settings.isPending ? (
            <Skeleton className="size-[72px]" />
          ) : qrUrl ? (
            // Signed, short-lived URL from R2: a plain img avoids image-host config.
            // eslint-disable-next-line @next/next/no-img-element
            <img
              alt="Payment QR preview"
              className="size-[72px] object-contain"
              src={qrUrl}
            />
          ) : (
            <QrCode aria-hidden="true" className="size-[72px] text-muted-foreground" />
          )}
          <b className="text-[13px] font-semibold">Scan the QR to pay</b>
          <span className="text-xs text-muted-foreground">
            Send {amount}, then upload your screenshot.
          </span>
        </div>
        <Button
          aria-disabled="true"
          className={`${BTN} w-full`}
          disabled
          type="button"
        >
          Upload proof
        </Button>
      </SectionBody>
    </SectionCard>
  )
}

export { PlayerPreviewCard }
