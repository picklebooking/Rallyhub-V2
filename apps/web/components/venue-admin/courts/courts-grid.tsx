import type { CourtResponse, CourtStatus } from "@workspace/shared"
import type { UseQueryResult } from "@tanstack/react-query"

import { Button } from "@workspace/ui/components/button"
import { Skeleton } from "@workspace/ui/components/skeleton"

import { CourtCard } from "@/components/venue-admin/courts/court-card"
import { SectionBody, SectionCard } from "@/components/venue-admin/ui"
import { getApiErrorMessage } from "@/lib/api/api-error"

const GRID = "grid grid-cols-[repeat(auto-fill,minmax(300px,1fr))] gap-5"

type CourtsGridProps = {
  query: UseQueryResult<CourtResponse[]>
  loading: boolean
  rateLabel: string
  busyCourtId: string | null
  onStatusChange: (court: CourtResponse, status: CourtStatus) => void
  onRename: (court: CourtResponse) => void
  onDelete: (court: CourtResponse) => void
}

function CourtsGrid({
  query,
  loading,
  rateLabel,
  busyCourtId,
  onStatusChange,
  onRename,
  onDelete,
}: CourtsGridProps): React.JSX.Element {
  if (loading || query.isPending) {
    return (
      <section aria-busy="true" aria-label="Courts" className={GRID}>
        <Skeleton className="h-[420px] rounded-xl" />
        <Skeleton className="h-[420px] rounded-xl" />
      </section>
    )
  }
  if (query.isError) {
    return (
      <SectionCard aria-label="Courts">
        <SectionBody
          className="flex flex-wrap items-center gap-3"
          role="alert"
        >
          <p className="text-muted-foreground">
            {getApiErrorMessage(query.error, "Couldn’t load your courts.")}
          </p>
          <Button
            className="h-9 rounded-lg"
            onClick={() => void query.refetch()}
            type="button"
            variant="outline"
          >
            Try again
          </Button>
        </SectionBody>
      </SectionCard>
    )
  }
  if (query.data.length === 0) {
    return (
      <SectionCard aria-label="Courts">
        <SectionBody className="text-center text-muted-foreground">
          No courts yet. Add your first one above.
        </SectionBody>
      </SectionCard>
    )
  }
  return (
    <section aria-label="Courts" className={GRID}>
      {query.data.map((court) => (
        <CourtCard
          busy={busyCourtId === court.id}
          court={court}
          key={court.id}
          onDelete={() => onDelete(court)}
          onRename={() => onRename(court)}
          onStatusChange={(status) => onStatusChange(court, status)}
          rateLabel={rateLabel}
        />
      ))}
    </section>
  )
}

export { CourtsGrid }
