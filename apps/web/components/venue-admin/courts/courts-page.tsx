"use client"

import { useState } from "react"
import { Plus } from "lucide-react"
import type { CourtResponse, CourtStatus } from "@workspace/shared"

import { Button } from "@workspace/ui/components/button"

import {
  AddCourtForm,
  NAME_INPUT_ID,
} from "@/components/venue-admin/courts/add-court-form"
import {
  DeleteCourtDialog,
  EditCourtDialog,
} from "@/components/venue-admin/courts/court-dialogs"
import {
  countCourts,
  venueRateLabel,
} from "@/components/venue-admin/courts/court-model"
import { CourtsGrid } from "@/components/venue-admin/courts/courts-grid"
import { CourtsKpis } from "@/components/venue-admin/courts/courts-kpis"
import { useSelectedVenue } from "@/components/venue-admin/shell/use-selected-venue"
import { PageHeader } from "@/components/venue-admin/ui"
import {
  useCourts,
  useDeleteCourt,
  useUpdateCourt,
} from "@/hooks/venue-admin/use-courts"
import { usePaymentSettings } from "@/hooks/venue-admin/use-venue-admin"

function CourtsPage(): React.JSX.Element {
  const { venue, isPending } = useSelectedVenue()
  const venueId = venue?.id
  const courts = useCourts(venueId)
  const paymentSettings = usePaymentSettings(venueId)
  const update = useUpdateCourt(venueId ?? "")
  const remove = useDeleteCourt(venueId ?? "")
  const [editing, setEditing] = useState<CourtResponse | null>(null)
  const [deleting, setDeleting] = useState<CourtResponse | null>(null)

  const counts = courts.data ? countCourts(courts.data) : null
  const busyCourtId = update.isPending
    ? (update.variables?.courtId ?? null)
    : null

  function changeStatus(court: CourtResponse, status: CourtStatus): void {
    update.mutate({ courtId: court.id, status })
  }

  return (
    <>
      <PageHeader
        actions={
          <Button
            className="h-9 rounded-lg"
            disabled={!venueId}
            onClick={() => document.getElementById(NAME_INPUT_ID)?.focus()}
            type="button"
          >
            <Plus aria-hidden="true" className="size-4" />
            Add court
          </Button>
        }
        description="The courts players can book at this venue."
        eyebrow="Manage"
        title="Courts"
      />
      <CourtsKpis counts={counts} />
      <AddCourtForm venueId={venueId} />
      <CourtsGrid
        busyCourtId={busyCourtId}
        loading={isPending}
        onDelete={setDeleting}
        onEdit={setEditing}
        onStatusChange={changeStatus}
        query={courts}
        rateLabel={venueRateLabel(paymentSettings.data)}
      />
      <EditCourtDialog
        court={editing}
        onClose={() => setEditing(null)}
        onSave={(courtId, input) =>
          update.mutate(
            { courtId, ...input },
            { onSuccess: () => setEditing(null) }
          )
        }
        pending={update.isPending}
      />
      <DeleteCourtDialog
        court={deleting}
        onClose={() => setDeleting(null)}
        onConfirm={(courtId) =>
          remove.mutate(courtId, { onSettled: () => setDeleting(null) })
        }
        pending={remove.isPending}
      />
    </>
  )
}

export { CourtsPage }
