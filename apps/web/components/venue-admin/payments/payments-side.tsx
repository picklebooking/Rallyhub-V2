"use client"

import Link from "next/link"
import { QrCode } from "lucide-react"

import { Button } from "@workspace/ui/components/button"
import { Skeleton } from "@workspace/ui/components/skeleton"

import { BTN_SM_OUTLINE } from "@/components/venue-admin/payments/button-styles"
import {
  ComingSoon,
  ListRow,
  SectionBody,
  SectionCard,
  SectionHeader,
} from "@/components/venue-admin/ui"
import { usePaymentSettings } from "@/hooks/venue-admin/use-venue-admin"

function PaymentMethodsCard({
  venueId,
  settingsHref,
}: {
  venueId: string
  settingsHref: string
}): React.JSX.Element {
  const settings = usePaymentSettings(venueId)
  const qrUrl = settings.data?.qrUrl ?? null
  return (
    <SectionCard aria-labelledby="pm-h">
      <SectionHeader
        actions={
          <Button asChild className={BTN_SM_OUTLINE} variant="outline">
            <Link href={settingsHref}>Manage</Link>
          </Button>
        }
        id="pm-h"
        title="Payment methods"
      />
      <SectionBody className="flex flex-col items-center gap-3.5 text-center">
        <div className="grid size-[148px] place-items-center overflow-hidden rounded-xl border border-border bg-surface-2 text-foreground">
          {settings.isPending ? (
            <Skeleton className="size-full" />
          ) : qrUrl ? (
            // Signed, short-lived URL from R2: a plain img avoids image-host config.
            // eslint-disable-next-line @next/next/no-img-element
            <img
              alt="Current payment QR"
              className="size-full object-contain"
              src={qrUrl}
            />
          ) : (
            <QrCode aria-hidden="true" className="size-24 text-muted-foreground" />
          )}
        </div>
        <div>
          <b className="font-semibold">Payment QR</b>
          <div className="text-[12.5px] text-muted-foreground">
            {settings.isError
              ? "Couldn’t load the QR."
              : settings.data && !settings.data.hasQr
                ? "No QR uploaded yet"
                : "Players see this QR at checkout"}
          </div>
        </div>
      </SectionBody>
    </SectionCard>
  )
}

function NextRemittanceCard(): React.JSX.Element {
  return (
    <ComingSoon block className="[&>*]:w-full">
      <SectionCard aria-labelledby="nx-h">
        <SectionHeader id="nx-h" title="Next remittance" />
        <ListRow title="Verified, unpaid out" trailing="—" />
        <ListRow title="Platform fees" trailing="—" />
        <ListRow
          className="rounded-b-xl bg-surface-2"
          title="You receive"
          trailing="—"
        />
      </SectionCard>
    </ComingSoon>
  )
}

export { NextRemittanceCard, PaymentMethodsCard }
