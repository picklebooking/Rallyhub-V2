"use client"

import { Pencil, Trash2 } from "lucide-react"
import type { CourtResponse, CourtStatus } from "@workspace/shared"

import { Button } from "@workspace/ui/components/button"
import { Switch } from "@workspace/ui/components/switch"

import { CourtArt } from "@/components/venue-admin/courts/court-art"
import {
  courtRateLabel,
  courtTypeLabel,
  STATUS_LABEL,
  STATUS_TONE,
} from "@/components/venue-admin/courts/court-model"
import {
  SectionBody,
  SectionCard,
  SectionFooter,
  StatusChip,
  ComingSoon,
} from "@/components/venue-admin/ui"

type CourtCardProps = {
  court: CourtResponse
  rateLabel: string
  busy: boolean
  onStatusChange: (status: CourtStatus) => void
  onEdit: () => void
  onDelete: () => void
}

const ROW = "flex items-center justify-between gap-3 text-[13px]"

function CourtCard({
  court,
  rateLabel,
  busy,
  onStatusChange,
  onEdit,
  onDelete,
}: CourtCardProps): React.JSX.Element {
  const maintenance = court.status === "MAINTENANCE"
  const bookable = court.status === "ACTIVE"

  return (
    <SectionCard aria-label={court.name} className="flex flex-col" role="group">
      <SectionBody className="pb-0">
        <CourtArt maintenance={maintenance} name={court.name} />
      </SectionBody>
      <SectionBody className="flex flex-1 flex-col gap-3.5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h3 className="font-heading text-base font-semibold break-words">
              {court.name}
            </h3>
            <div className="text-[13px] text-muted-foreground">
              {courtTypeLabel(court)}
            </div>
          </div>
          <StatusChip tone={STATUS_TONE[court.status]}>
            {STATUS_LABEL[court.status]}
          </StatusChip>
        </div>
        <div>
          <div className={`${ROW} mb-1.5`}>
            <span className="text-muted-foreground">Utilization this week</span>
            <ComingSoon>
              <b className="tabular-nums">—</b>
            </ComingSoon>
          </div>
          <div
            aria-hidden="true"
            className="h-1.5 rounded-full border border-border bg-tray"
          />
        </div>
        <div className={ROW}>
          <span className="text-muted-foreground">
            {maintenance ? "Reopens" : "Next booking"}
          </span>
          <ComingSoon>
            <b>—</b>
          </ComingSoon>
        </div>
        <div className={ROW}>
          <span className="text-muted-foreground">
            {court.hourlyRate ? "Court rate" : "Venue rate"}
          </span>
          <b className="tabular-nums">
            {court.hourlyRate ? courtRateLabel(court) : rateLabel}
          </b>
        </div>
      </SectionBody>
      <SectionFooter>
        <div className="flex items-center gap-2.5 text-[13px]">
          <Switch
            aria-label={`${court.name} bookable`}
            checked={bookable}
            disabled={busy}
            onCheckedChange={(on) => onStatusChange(on ? "ACTIVE" : "INACTIVE")}
          />
          {bookable ? "Bookable" : "Closed to bookings"}
        </div>
        <div className="flex items-center gap-1.5">
          <Button
            className="h-[30px] rounded-[7px] px-2.5 text-xs"
            onClick={onEdit}
            type="button"
            variant="outline"
          >
            <Pencil aria-hidden="true" className="size-[15px]" />
            Edit
          </Button>
          <Button
            className="h-[30px] rounded-[7px] px-2.5 text-xs"
            disabled={busy}
            onClick={() =>
              onStatusChange(maintenance ? "ACTIVE" : "MAINTENANCE")
            }
            type="button"
            variant="outline"
          >
            {maintenance ? "Reopen" : "Maintenance"}
          </Button>
          <Button
            aria-label={`Delete ${court.name}`}
            className="h-[30px] rounded-[7px] px-2 text-bad"
            onClick={onDelete}
            type="button"
            variant="outline"
          >
            <Trash2 aria-hidden="true" className="size-[15px]" />
          </Button>
        </div>
      </SectionFooter>
    </SectionCard>
  )
}

export { CourtCard }
