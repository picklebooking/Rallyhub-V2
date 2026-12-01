"use client"

import Link from "next/link"
import { ChevronLeft } from "lucide-react"

import { Button } from "@workspace/ui/components/button"
import { Skeleton } from "@workspace/ui/components/skeleton"

import { BTN, BTN_OUTLINE } from "@/components/venue-admin/payments/button-styles"
import { CheckingRulesCard } from "@/components/venue-admin/payments/checking-rules-card"
import {
  BankTransferCard,
  MayaCard,
} from "@/components/venue-admin/payments/disabled-method-cards"
import { PlayerPreviewCard } from "@/components/venue-admin/payments/player-preview-card"
import { QrUpload } from "@/components/venue-admin/qr-upload"
import { useSelectedVenue } from "@/components/venue-admin/shell/use-selected-venue"
import {
  ComingSoon,
  PageHeader,
  SectionBody,
  SectionCard,
  StatusChip,
} from "@/components/venue-admin/ui"
import { usePaymentSettings } from "@/hooks/venue-admin/use-venue-admin"
import { withVenueParam } from "@/lib/venue-admin/selected-venue"

const MODE_LABELS = {
  MANUAL_QR: "Manual QR",
  PAYMONGO: "PayMongo",
} as const

function PaymentModeNote({
  venueId,
  ratesHref,
}: {
  venueId: string
  ratesHref: string
}): React.JSX.Element {
  const settings = usePaymentSettings(venueId)
  return (
    <SectionCard aria-label="Payment mode">
      <SectionBody className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <b className="font-semibold">Payment mode</b>
          <p className="text-[12.5px] text-muted-foreground">
            Set by RallyHub. Hourly rates live under{" "}
            <Link
              className="font-medium text-primary-soft-foreground hover:underline"
              href={ratesHref}
            >
              Rates and hours
            </Link>
            .
          </p>
        </div>
        {settings.data ? (
          <StatusChip noDot tone="neutral">
            {MODE_LABELS[settings.data.paymentMode]}
          </StatusChip>
        ) : (
          <span className="text-muted-foreground">—</span>
        )}
      </SectionBody>
    </SectionCard>
  )
}

function PaymentSettingsPage(): React.JSX.Element {
  const { venue, venues, isPending } = useSelectedVenue()
  const back = withVenueParam("/venue-admin/payments", venue?.id, venues.length)
  const rates = withVenueParam("/venue-admin/rates", venue?.id, venues.length)

  return (
    <>
      <PageHeader
        actions={
          <>
            <Button asChild className={BTN_OUTLINE} variant="outline">
              <Link href={back}>
                <ChevronLeft className="size-[18px]" />
                Back to payments
              </Link>
            </Button>
            <ComingSoon>
              <Button
                aria-disabled="true"
                className={BTN}
                disabled
                type="button"
              >
                Save changes
              </Button>
            </ComingSoon>
          </>
        }
        description="Where players send money, and how long you hold their slot while you check."
        eyebrow="Money"
        title="Payment settings"
      />

      {isPending ? (
        <Skeleton className="h-64 w-full" />
      ) : venue ? (
        <div className="grid items-start gap-5 min-[901px]:grid-cols-[minmax(0,1fr)_minmax(0,320px)]">
          <div className="flex flex-col gap-5">
            <QrUpload key={venue.id} venueId={venue.id} />
            <MayaCard />
            <BankTransferCard />
          </div>
          <div className="flex flex-col gap-5">
            <PaymentModeNote ratesHref={rates} venueId={venue.id} />
            <CheckingRulesCard />
            <PlayerPreviewCard key={venue.id} venueId={venue.id} />
          </div>
        </div>
      ) : null}
    </>
  )
}

export { PaymentSettingsPage }
