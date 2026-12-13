"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import type { VenueRequestSummary } from "@workspace/shared"

import { Button } from "@workspace/ui/components/button"
import { Skeleton } from "@workspace/ui/components/skeleton"

import { CreateInviteDialog } from "@/components/platform/create-invite-dialog"
import {
  BTN_OUTLINE,
  BTN_SM,
} from "@/components/venue-admin/overview/button-styles"
import {
  PageHeader,
  SectionCard,
  SectionHeader,
  StatusChip,
  TableCard,
  TD_CLASS,
  TH_CLASS,
  TR_CLASS,
} from "@/components/venue-admin/ui"
import {
  useSetVenueRequestHandled,
  useVenueRequests,
} from "@/hooks/platform/use-venue-requests"
import { inviteDateTime } from "@/lib/platform/owner-invites"

const HEADINGS = ["Venue", "Contact", "Courts", "Page", "Received", "Status"]

/** The note saved on an invite made from a request (the API allows 500 characters). */
const inviteNote = (request: VenueRequestSummary): string =>
  `${request.venueName}, ${request.city} (${request.contactName})`.slice(0, 500)

function VenueRequestsPage({ userId }: { userId: string }): React.JSX.Element {
  const router = useRouter()
  const requests = useVenueRequests(userId)
  const setHandled = useSetVenueRequestHandled()
  const [inviting, setInviting] = useState<VenueRequestSummary | null>(null)
  // A failed refetch keeps the old rows; never show them once access may be gone.
  const rows = requests.isError ? null : requests.data?.requests

  return (
    <>
      <PageHeader
        description="Venues that asked to join from the For facilities page."
        eyebrow="Platform"
        title="Venue requests"
      />

      {requests.isError ? (
        <SectionCard
          className="flex flex-wrap items-center justify-between gap-3 px-5 py-4"
          role="alert"
        >
          <span>Couldn’t load the requests.</span>
          <Button
            className={BTN_OUTLINE}
            onClick={() => void requests.refetch()}
            variant="outline"
          >
            Try again
          </Button>
        </SectionCard>
      ) : null}

      {rows ? (
        <TableCard
          header={
            <SectionHeader
              description="Waiting first, newest first"
              title="All requests"
            />
          }
          label="Venue requests"
        >
          {rows.length ? (
            <table className="w-full min-w-[860px] border-separate border-spacing-0">
              <thead>
                <tr>
                  {HEADINGS.map((heading) => (
                    <th className={TH_CLASS} key={heading} scope="col">
                      {heading}
                    </th>
                  ))}
                  <th className={`${TH_CLASS} relative`} scope="col">
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {rows.map((request) => (
                  <tr className={TR_CLASS} key={request.id}>
                    <td className={`${TD_CLASS} max-w-56 break-words`}>
                      <div className="font-medium">{request.venueName}</div>
                      <div className="text-[12.5px] text-muted-foreground">
                        {request.city}
                      </div>
                    </td>
                    <td className={`${TD_CLASS} max-w-64 break-words`}>
                      <div className="font-medium">{request.contactName}</div>
                      <div className="text-[12.5px] text-muted-foreground">
                        {request.email}
                      </div>
                    </td>
                    <td className={TD_CLASS}>{request.courtCount}</td>
                    {/* Typed by a stranger, so shown as text and never as a link. */}
                    <td className={`${TD_CLASS} max-w-56 break-all`}>
                      {request.socialPage}
                    </td>
                    <td className={`${TD_CLASS} whitespace-nowrap`}>
                      {inviteDateTime(request.createdAt)}
                    </td>
                    <td className={TD_CLASS}>
                      <StatusChip tone={request.handledAt ? "neutral" : "warn"}>
                        {request.handledAt ? "Done" : "New"}
                      </StatusChip>
                    </td>
                    <td className={`${TD_CLASS} text-right whitespace-nowrap`}>
                      <div className="flex justify-end gap-1.5">
                        <Button
                          aria-label={`Invite ${request.venueName}`}
                          className={BTN_SM}
                          onClick={() => setInviting(request)}
                          variant="outline"
                        >
                          Invite
                        </Button>
                        <Button
                          aria-label={`${request.handledAt ? "Reopen" : "Mark done"}: ${request.venueName}`}
                          className={BTN_SM}
                          disabled={setHandled.isPending}
                          onClick={() =>
                            setHandled.mutate({
                              id: request.id,
                              handled: !request.handledAt,
                            })
                          }
                          variant="outline"
                        >
                          {request.handledAt ? "Reopen" : "Mark done"}
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <p className="px-5 py-10 text-center text-muted-foreground">
              No requests yet.
            </p>
          )}
        </TableCard>
      ) : requests.isError ? null : (
        <SectionCard aria-label="Loading requests" className="grid gap-3 p-5">
          <Skeleton className="h-9" />
          <Skeleton className="h-9" />
          <Skeleton className="h-9" />
        </SectionCard>
      )}

      <CreateInviteDialog
        onAccessLost={(lost) =>
          lost === "signed-out" ? router.replace("/sign-in") : router.refresh()
        }
        onChanged={() => undefined}
        onClose={() => setInviting(null)}
        open={inviting !== null}
        prefill={
          inviting
            ? { email: inviting.email, note: inviteNote(inviting) }
            : undefined
        }
      />
    </>
  )
}

export { VenueRequestsPage }
