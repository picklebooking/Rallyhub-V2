"use client"

import { useState } from "react"
import type { CourtResponse, CourtStatus } from "@workspace/shared"

import { Button } from "@workspace/ui/components/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@workspace/ui/components/dialog"
import { Input } from "@workspace/ui/components/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@workspace/ui/components/select"
import { Skeleton } from "@workspace/ui/components/skeleton"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@workspace/ui/components/table"

import { useSelectedVenue } from "@/components/venue-admin/shell/use-selected-venue"
import {
  useCourts,
  useCreateCourt,
  useDeleteCourt,
  useUpdateCourt,
} from "@/hooks/venue-admin/use-courts"
import { getApiErrorMessage } from "@/lib/api/api-error"

const STATUS_LABEL: Record<CourtStatus, string> = {
  ACTIVE: "Active",
  MAINTENANCE: "Maintenance",
  INACTIVE: "Inactive",
}
const STATUS_HELP: Record<CourtStatus, string> = {
  ACTIVE: "Players can book it.",
  MAINTENANCE: "Temporarily closed to bookings.",
  INACTIVE: "Closed to bookings until you turn it back on.",
}
const MAX_NAME = 40

function CourtRow({
  court,
  onDelete,
  onRename,
  onStatus,
}: {
  court: CourtResponse
  onDelete: () => void
  onRename: () => void
  onStatus: (status: CourtStatus) => void
}) {
  return (
    <TableRow className="border-line-soft hover:bg-surface-soft">
      <TableCell className="px-3 py-3.5 align-middle">
        <span className="block text-[15px] font-semibold">{court.name}</span>
        <span className="block text-muted-foreground">
          {STATUS_HELP[court.status]}
        </span>
      </TableCell>
      <TableCell className="px-3 py-3.5 align-middle">
        <Select
          onValueChange={(value) => onStatus(value as CourtStatus)}
          value={court.status}
        >
          <SelectTrigger
            aria-label={`Status of ${court.name}`}
            className="min-h-11 w-44"
          >
            <SelectValue />
          </SelectTrigger>
          <SelectContent className="site-theme font-workspace">
            {(Object.keys(STATUS_LABEL) as CourtStatus[]).map((status) => (
              <SelectItem key={status} value={status}>
                {STATUS_LABEL[status]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </TableCell>
      <TableCell className="px-3 py-3.5 text-right align-middle">
        <div className="flex justify-end gap-2">
          <Button
            className="min-h-11 rounded-full px-4"
            onClick={onRename}
            type="button"
            variant="outline"
          >
            Rename
          </Button>
          <Button
            className="min-h-11 rounded-full px-4"
            onClick={onDelete}
            type="button"
            variant="outline"
          >
            Delete
          </Button>
        </div>
      </TableCell>
    </TableRow>
  )
}

function CourtsPage() {
  const { venue, isPending } = useSelectedVenue()
  const venueId = venue?.id
  const courts = useCourts(venueId)
  const create = useCreateCourt(venueId ?? "")
  const update = useUpdateCourt(venueId ?? "")
  const remove = useDeleteCourt(venueId ?? "")
  const [newName, setNewName] = useState("")
  const [renaming, setRenaming] = useState<CourtResponse | null>(null)
  const [renameValue, setRenameValue] = useState("")
  const [deleting, setDeleting] = useState<CourtResponse | null>(null)

  const trimmed = newName.trim()
  const rows = courts.data ?? []

  return (
    <div className="flex flex-col gap-6 p-4 md:p-8">
      <header className="space-y-2">
        <h1 className="font-heading text-[clamp(26px,3vw,34px)] leading-[1.1] font-semibold tracking-[-0.02em]">
          Courts
        </h1>
        <p className="max-w-prose text-muted-foreground">
          Add the courts players can book and take one out of play for
          maintenance. A court that is not Active disappears from booking.
        </p>
      </header>

      <section
        aria-labelledby="add-court"
        className="rounded-[24px] border border-border bg-card p-5 md:p-6"
      >
        <h2
          className="font-heading text-xl font-semibold tracking-[-0.02em]"
          id="add-court"
        >
          Add a court
        </h2>
        <form
          className="mt-4 flex flex-wrap items-end gap-3"
          onSubmit={(event) => {
            event.preventDefault()
            if (!trimmed || !venueId) return
            create.mutate(trimmed, { onSuccess: () => setNewName("") })
          }}
        >
          <label className="flex min-w-0 flex-1 basis-60 flex-col gap-1.5 text-sm font-medium">
            Court name
            <Input
              className="min-h-11"
              maxLength={MAX_NAME}
              onChange={(event) => setNewName(event.target.value)}
              placeholder="Court 1"
              value={newName}
            />
          </label>
          <Button
            className="min-h-11 rounded-full px-6"
            disabled={!trimmed || create.isPending || !venueId}
            type="submit"
          >
            {create.isPending ? "Adding…" : "Add court"}
          </Button>
        </form>
      </section>

      <section
        aria-labelledby="court-list"
        className="rounded-[24px] border border-border bg-card p-5 md:p-6"
      >
        <h2
          className="font-heading text-xl font-semibold tracking-[-0.02em]"
          id="court-list"
        >
          {venue ? `${venue.name} courts` : "Courts"}
        </h2>
        {isPending || courts.isPending ? (
          <div className="mt-4 space-y-3">
            <Skeleton className="h-16 w-full rounded-2xl" />
            <Skeleton className="h-16 w-full rounded-2xl" />
          </div>
        ) : courts.isError ? (
          <div className="mt-4 flex flex-wrap items-center gap-3" role="alert">
            <p className="text-sm text-muted-foreground">
              {getApiErrorMessage(courts.error, "Couldn’t load your courts.")}
            </p>
            <Button
              className="min-h-11 rounded-full"
              onClick={() => void courts.refetch()}
              type="button"
              variant="outline"
            >
              Try again
            </Button>
          </div>
        ) : rows.length === 0 ? (
          <p className="mt-4 text-sm text-muted-foreground">
            No courts yet. Add your first one above.
          </p>
        ) : (
          <Table className="mt-3">
            <TableHeader>
              <TableRow className="border-line-soft hover:bg-transparent">
                <TableHead className="h-10 px-3 text-xs font-medium text-muted-foreground">Court</TableHead>
                <TableHead className="h-10 px-3 text-xs font-medium text-muted-foreground">Status</TableHead>
                <TableHead className="h-10 px-3">
                  <span className="sr-only">Actions</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
            {rows.map((court) => (
              <CourtRow
                court={court}
                key={court.id}
                onDelete={() => setDeleting(court)}
                onRename={() => {
                  setRenaming(court)
                  setRenameValue(court.name)
                }}
                onStatus={(status) =>
                  update.mutate({ courtId: court.id, status })
                }
              />
            ))}
            </TableBody>
          </Table>
        )}
      </section>

      <Dialog
        onOpenChange={(open) => {
          if (!open) setRenaming(null)
        }}
        open={renaming !== null}
      >
        <DialogContent className="site-theme font-workspace sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Rename court</DialogTitle>
            <DialogDescription>
              Players see this name when they book.
            </DialogDescription>
          </DialogHeader>
          <Input
            aria-label="Court name"
            className="min-h-11"
            maxLength={MAX_NAME}
            onChange={(event) => setRenameValue(event.target.value)}
            value={renameValue}
          />
          <DialogFooter>
            <Button
              className="min-h-11 rounded-full"
              onClick={() => setRenaming(null)}
              type="button"
              variant="outline"
            >
              Cancel
            </Button>
            <Button
              className="min-h-11 rounded-full"
              disabled={
                !renameValue.trim() ||
                renameValue.trim() === renaming?.name ||
                update.isPending
              }
              onClick={() => {
                if (!renaming) return
                update.mutate(
                  { courtId: renaming.id, name: renameValue.trim() },
                  { onSuccess: () => setRenaming(null) }
                )
              }}
              type="button"
            >
              Save name
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog
        onOpenChange={(open) => {
          if (!open) setDeleting(null)
        }}
        open={deleting !== null}
      >
        <DialogContent className="site-theme font-workspace sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Delete {deleting?.name}?</DialogTitle>
            <DialogDescription>
              A court with booking history can&apos;t be deleted. Set it to
              Inactive instead to keep the history.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              className="min-h-11 rounded-full"
              onClick={() => setDeleting(null)}
              type="button"
              variant="outline"
            >
              Keep court
            </Button>
            <Button
              className="min-h-11 rounded-full"
              disabled={remove.isPending}
              onClick={() => {
                if (!deleting) return
                remove.mutate(deleting.id, {
                  onSettled: () => setDeleting(null),
                })
              }}
              type="button"
              variant="destructive"
            >
              {remove.isPending ? "Deleting…" : "Delete court"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

export { CourtsPage }
