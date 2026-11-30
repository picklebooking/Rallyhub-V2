"use client"

import Link from "next/link"
import {
  CalendarOffIcon,
  ClipboardListIcon,
  CreditCardIcon,
} from "lucide-react"
import type { VenueClosure, VenueDashboardResponse } from "@workspace/shared"

import { Button } from "@workspace/ui/components/button"

import { BTN_SM } from "@/components/venue-admin/overview/button-styles"
import { SetupProgress } from "@/components/venue-admin/overview/setup-progress"
import {
  IconTile,
  ListRow,
  SectionCard,
  SectionHeader,
} from "@/components/venue-admin/ui"
import { formatClock, formatWait } from "@/lib/venue-admin/dashboard-view"
import {
  closureSubtitle,
  closureTitle,
  oldestProofText,
  plural,
  unpaidBlocks,
} from "@/lib/venue-admin/overview-attention"

function RowLink({
  href,
  children,
}: {
  href: string
  children: string
}): React.JSX.Element {
  return (
    <Button asChild className={BTN_SM} variant="outline">
      <Link href={href}>{children}</Link>
    </Button>
  )
}

/** Open work for the operator today, plus setup progress. */
function NeedsAttention({
  data,
  closures,
  now,
  venueId,
  hrefs,
}: {
  data: VenueDashboardResponse
  closures: readonly VenueClosure[]
  now: Date | null
  venueId: string
  hrefs: { payments: string; bookings: string; calendar: string }
}): React.JSX.Element {
  const proofs = data.kpis.paymentsToVerify
  const unpaid = unpaidBlocks(data.courts, now)
  const total =
    (proofs.count > 0 ? 1 : 0) + (unpaid.length > 0 ? 1 : 0) + closures.length
  const items = proofs.count + unpaid.length + closures.length
  const firstUnpaid = unpaid[0]

  return (
    <SectionCard aria-labelledby="na-h">
      <SectionHeader
        description={
          items === 0
            ? "Nothing open"
            : `${plural(items, "open item", "open items")}`
        }
        id="na-h"
        title="Needs attention"
      />
      {total === 0 ? (
        <ListRow
          leading={
            <IconTile tone="ok">
              <CreditCardIcon />
            </IconTile>
          }
          subtitle="No payment proofs, unpaid bookings or closures need you."
          title="All caught up"
        />
      ) : null}
      {proofs.count > 0 ? (
        <ListRow
          leading={
            <IconTile tone="warn">
              <CreditCardIcon />
            </IconTile>
          }
          subtitle={oldestProofText(
            proofs.oldestWaitingMinutes,
            formatWait(proofs.oldestWaitingMinutes ?? 0)
          )}
          title={`${plural(proofs.count, "payment proof", "payment proofs")} to review`}
          trailing={<RowLink href={hrefs.payments}>Review</RowLink>}
        />
      ) : null}
      {firstUnpaid ? (
        <ListRow
          leading={
            <IconTile tone="info">
              <ClipboardListIcon />
            </IconTile>
          }
          subtitle={`${firstUnpaid.courtName}, ${formatClock(firstUnpaid.start, data.timezone)}`}
          title={`${plural(unpaid.length, "booking", "bookings")} awaiting payment`}
          trailing={<RowLink href={hrefs.bookings}>Open</RowLink>}
        />
      ) : null}
      {closures.map((closure) => (
        <ListRow
          key={closure.id}
          leading={
            <IconTile tone="bad">
              <CalendarOffIcon />
            </IconTile>
          }
          subtitle={closureSubtitle(closure)}
          title={closureTitle(closure, data.courts, data.timezone)}
          trailing={<RowLink href={hrefs.calendar}>View</RowLink>}
        />
      ))}
      <SetupProgress venueId={venueId} />
    </SectionCard>
  )
}

export { NeedsAttention }
