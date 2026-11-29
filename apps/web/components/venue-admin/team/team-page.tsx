"use client"

import { useState } from "react"
import type { VenueTeamMember } from "@workspace/shared"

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
import { Skeleton } from "@workspace/ui/components/skeleton"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@workspace/ui/components/table"
import { cn } from "@workspace/ui/lib/utils"

import { useSelectedVenue } from "@/components/venue-admin/shell/use-selected-venue"
import {
  useAddTeamMember,
  useRemoveTeamMember,
  useVenueTeam,
} from "@/hooks/venue-admin/use-venue-team"
import { getApiErrorMessage } from "@/lib/api/api-error"

const HEAD = "h-10 px-3 text-xs font-medium text-muted-foreground"
const CELL = "px-3 py-3.5 align-middle"
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function TeamPage() {
  const { venue, isPending } = useSelectedVenue()
  const venueId = venue?.id
  const team = useVenueTeam(venueId)
  const add = useAddTeamMember(venueId ?? "")
  const remove = useRemoveTeamMember(venueId ?? "")
  const [email, setEmail] = useState("")
  const [removing, setRemoving] = useState<VenueTeamMember | null>(null)

  const trimmed = email.trim()
  const valid = EMAIL.test(trimmed)
  const data = team.data

  return (
    <div className="flex flex-col gap-6 p-4 md:p-8">
      <header className="space-y-2">
        <h1 className="font-heading text-[clamp(26px,3vw,34px)] leading-[1.1] font-semibold tracking-[-0.02em]">
          Team
        </h1>
        <p className="max-w-prose text-muted-foreground">
          People who can manage {venue ? venue.name : "this venue"}: confirm
          payments, see bookings and edit courts.
        </p>
      </header>

      {data?.canManage ? (
        <section
          aria-labelledby="add-member"
          className="rounded-[24px] border border-border bg-card p-5 md:p-6"
        >
          <h2
            className="font-heading text-xl font-semibold tracking-[-0.02em]"
            id="add-member"
          >
            Add staff
          </h2>
          <p className="mt-1 max-w-prose text-sm text-muted-foreground">
            They need a RallyHub account first. Staff you add can manage only
            this venue.
          </p>
          <form
            className="mt-4 flex flex-wrap items-end gap-3"
            onSubmit={(event) => {
              event.preventDefault()
              if (!valid) return
              add.mutate(trimmed, { onSuccess: () => setEmail("") })
            }}
          >
            <label className="flex min-w-0 flex-1 basis-64 flex-col gap-1.5 text-sm font-medium">
              Email
              <Input
                autoComplete="off"
                className="min-h-11"
                onChange={(event) => setEmail(event.target.value)}
                placeholder="name@example.com"
                type="email"
                value={email}
              />
            </label>
            <Button
              className="min-h-11 rounded-full px-6"
              disabled={!valid || add.isPending}
              type="submit"
            >
              {add.isPending ? "Adding…" : "Add staff"}
            </Button>
          </form>
        </section>
      ) : null}

      <section
        aria-labelledby="members-heading"
        className="rounded-[24px] border border-border bg-card p-5 md:p-6"
      >
        <h2
          className="font-heading text-xl font-semibold tracking-[-0.02em]"
          id="members-heading"
        >
          People with access
        </h2>
        {isPending || team.isPending ? (
          <div className="mt-4 space-y-3">
            <Skeleton className="h-12 w-full rounded-xl" />
            <Skeleton className="h-12 w-full rounded-xl" />
          </div>
        ) : team.isError || !data ? (
          <div className="mt-4 flex flex-wrap items-center gap-3" role="alert">
            <p className="text-sm text-muted-foreground">
              {getApiErrorMessage(team.error, "Couldn’t load your team.")}
            </p>
            <Button
              className="min-h-11 rounded-full"
              onClick={() => void team.refetch()}
              type="button"
              variant="outline"
            >
              Try again
            </Button>
          </div>
        ) : data.members.length === 0 ? (
          <p className="mt-4 text-sm text-muted-foreground">
            No one has access yet.
          </p>
        ) : (
          <>
            <Table className="mt-3">
              <TableHeader>
                <TableRow className="border-line-soft hover:bg-transparent">
                  <TableHead className={HEAD}>Person</TableHead>
                  <TableHead className={HEAD}>Role</TableHead>
                  <TableHead className={HEAD}>Access</TableHead>
                  <TableHead className={HEAD}>
                    <span className="sr-only">Action</span>
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.members.map((member) => (
                  <TableRow
                    className="border-line-soft hover:bg-surface-soft"
                    key={member.id}
                  >
                    <TableCell className={CELL}>
                      <span className="block font-medium">
                        {member.name ?? member.email}
                        {member.isYou ? (
                          <span className="ml-2 text-muted-foreground">
                            (you)
                          </span>
                        ) : null}
                      </span>
                      {member.name ? (
                        <span className="block text-muted-foreground">
                          {member.email}
                        </span>
                      ) : null}
                    </TableCell>
                    <TableCell className={CELL}>
                      <span
                        className={cn(
                          "inline-block rounded-full px-2.5 py-1 text-xs font-medium",
                          member.role === "OWNER"
                            ? "bg-primary text-primary-foreground"
                            : "bg-blue-soft text-blue-soft-foreground"
                        )}
                      >
                        {member.role === "OWNER" ? "Owner" : "Staff"}
                      </span>
                    </TableCell>
                    <TableCell className={`${CELL} text-muted-foreground`}>
                      {member.scope === "TENANT"
                        ? "All venues in your business"
                        : "This venue only"}
                    </TableCell>
                    <TableCell className={`${CELL} text-right`}>
                      {member.canRemove ? (
                        <Button
                          className="min-h-11 rounded-full px-4"
                          onClick={() => setRemoving(member)}
                          type="button"
                          variant="outline"
                        >
                          Remove
                        </Button>
                      ) : null}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            {!data.canManage ? (
              <p className="mt-3 text-sm text-muted-foreground">
                Only business owners can add or remove people.
              </p>
            ) : null}
          </>
        )}
      </section>

      <Dialog
        onOpenChange={(open) => {
          if (!open) setRemoving(null)
        }}
        open={removing !== null}
      >
        <DialogContent className="site-theme font-workspace sm:max-w-md">
          <DialogHeader>
            <DialogTitle>
              Remove {removing?.name ?? removing?.email}?
            </DialogTitle>
            <DialogDescription>
              They will lose access to this venue straight away. Their account
              and booking history stay as they are.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              className="min-h-11 rounded-full"
              onClick={() => setRemoving(null)}
              type="button"
              variant="outline"
            >
              Keep access
            </Button>
            <Button
              className="min-h-11 rounded-full"
              disabled={remove.isPending}
              onClick={() => {
                if (!removing) return
                remove.mutate(removing.id, {
                  onSettled: () => setRemoving(null),
                })
              }}
              type="button"
              variant="destructive"
            >
              {remove.isPending ? "Removing…" : "Remove access"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

export { TeamPage }
