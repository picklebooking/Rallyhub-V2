"use client"

import { useMemo, useState } from "react"
import Link from "next/link"
import { PackageX, Plus } from "lucide-react"
import type { EquipmentItem } from "@workspace/shared"

import { Button } from "@workspace/ui/components/button"

import {
  EquipmentFormDialog,
  RemoveEquipmentDialog,
} from "@/components/venue-admin/equipment/equipment-dialogs"
import {
  filterEquipment,
  type EquipmentStatusFilter,
} from "@/components/venue-admin/equipment/equipment-model"
import { EquipmentStats } from "@/components/venue-admin/equipment/equipment-stats"
import { EquipmentTable } from "@/components/venue-admin/equipment/equipment-table"
import { EquipmentToolbar } from "@/components/venue-admin/equipment/equipment-toolbar"
import { useSelectedVenue } from "@/components/venue-admin/shell/use-selected-venue"
import { Banner, PageHeader, TableCard } from "@/components/venue-admin/ui"
import {
  useRemoveEquipment,
  useSaveEquipment,
  useSetEquipmentActive,
  useVenueEquipment,
} from "@/hooks/venue-admin/use-venue-equipment"
import { withVenueParam } from "@/lib/venue-admin/selected-venue"

/** Equipment players can rent at checkout. */
function EquipmentPage(): React.JSX.Element {
  const { venue, venues, isPending } = useSelectedVenue()
  const venueId = venue?.id
  const settingsHref = withVenueParam("/settings", venueId, venues.length)
  const query = useVenueEquipment(venueId)
  const save = useSaveEquipment(venueId ?? "")
  const setActive = useSetEquipmentActive(venueId ?? "")
  const remove = useRemoveEquipment(venueId ?? "")
  const [search, setSearch] = useState("")
  const [status, setStatus] = useState<EquipmentStatusFilter>("all")
  const [editing, setEditing] = useState<EquipmentItem | "new" | null>(null)
  const [removing, setRemoving] = useState<EquipmentItem | null>(null)

  const items = useMemo(
    () => filterEquipment(query.data?.items ?? [], search, status),
    [query.data, search, status]
  )
  const busyId = setActive.isPending
    ? (setActive.variables?.equipmentId ?? null)
    : null

  return (
    <>
      <PageHeader
        actions={
          <Button
            className="h-9 gap-2 rounded-lg px-3.5 text-[13px] font-medium"
            disabled={!venueId}
            onClick={() => setEditing("new")}
            type="button"
          >
            <Plus aria-hidden="true" className="size-4" />
            Add equipment
          </Button>
        }
        description="Items players can add to a booking at checkout."
        eyebrow={venue?.name}
        title="Equipment rental"
      />

      {query.data && !query.data.enabled ? (
        <Banner
          actions={
            <Button asChild className="h-9 rounded-lg" variant="outline">
              <Link href={`${settingsHref}#features`}>Open settings</Link>
            </Button>
          }
          description="Players don't see these items until you turn on Equipment rental in Settings, Features."
          icon={<PackageX aria-hidden="true" />}
          title="Equipment rental is off"
        />
      ) : null}

      <EquipmentStats stats={query.data?.stats} />

      <TableCard
        header={
          <EquipmentToolbar
            onSearchChange={setSearch}
            onStatusChange={setStatus}
            search={search}
            status={status}
          />
        }
        label="Equipment"
      >
        <EquipmentTable
          busyId={busyId}
          filtered={search.trim() !== "" || status !== "all"}
          items={items}
          loading={isPending}
          onEdit={setEditing}
          onRemove={setRemoving}
          onToggleActive={(item, isActive) =>
            setActive.mutate({ equipmentId: item.id, isActive })
          }
          query={query}
        />
      </TableCard>

      <EquipmentFormDialog
        onClose={() => setEditing(null)}
        onSave={(input) =>
          save.mutateAsync({
            equipmentId: editing && editing !== "new" ? editing.id : undefined,
            input,
          })
        }
        pending={save.isPending}
        target={editing}
      />
      <RemoveEquipmentDialog
        item={removing}
        onClose={() => setRemoving(null)}
        onConfirm={(equipmentId) =>
          remove.mutate(equipmentId, { onSettled: () => setRemoving(null) })
        }
        pending={remove.isPending}
      />
    </>
  )
}

export { EquipmentPage }
