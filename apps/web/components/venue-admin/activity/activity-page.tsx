"use client"

import { useMemo, useState } from "react"
import { Download } from "lucide-react"

import { Button } from "@workspace/ui/components/button"

import { ActivityFiltersBar } from "@/components/venue-admin/activity/activity-filters"
import { ActivityTable } from "@/components/venue-admin/activity/activity-table"
import { useSelectedVenue } from "@/components/venue-admin/shell/use-selected-venue"
import { PageHeader, TableCard } from "@/components/venue-admin/ui"
import {
  useActivityFilterOptions,
  useActivityLog,
  useExportActivityLog,
} from "@/hooks/venue-admin/use-activity-log"
import { useViewerTimeZone } from "@/hooks/use-viewer-time-zone"
import { getApiErrorMessage } from "@/lib/api/api-error"
import {
  activityFiltersSchema,
  toApiRange,
  type ActivityFilters,
} from "@/lib/validations/activity-log"

/** Keyed by tenant so filters from one business never leak into another. */
function ActivityPage(): React.JSX.Element {
  const { venue, isPending } = useSelectedVenue()
  const tenantId = venue?.tenantId
  if (!isPending && !tenantId)
    return (
      <>
        <PageHeader
          description="Who did what, and when. Entries can’t be edited or deleted."
          eyebrow="Manage"
          title="Activity"
        />
        <p className="rounded-xl border border-border bg-card px-4 py-6 text-sm text-muted-foreground">
          Couldn’t find a venue for this account, so there is no activity to
          show. Reload the page, or pick a venue from the sidebar.
        </p>
      </>
    )
  return (
    <ActivityContent
      key={tenantId ?? "pending"}
      tenantId={tenantId}
      venuePending={isPending}
    />
  )
}

function ActivityContent({
  tenantId,
  venuePending,
}: {
  tenantId: string | undefined
  venuePending: boolean
}): React.JSX.Element {
  const timeZone = useViewerTimeZone()
  const [filters, setFilters] = useState<ActivityFilters>({})

  const parsed = activityFiltersSchema.safeParse(filters)
  const rangeError = parsed.success
    ? null
    : (parsed.error.issues[0]?.message ?? null)
  // While the filters are invalid the list keeps its last good results and
  // Export is disabled, so what is shown always matches what is exported.
  const query = {
    venueId: filters.venueId,
    actorId: filters.actorId,
    category: filters.category,
    includeArchived: filters.includeArchived,
    ...toApiRange(filters),
  }

  const log = useActivityLog(tenantId, query, parsed.success)
  const options = useActivityFilterOptions(tenantId)
  const exporting = useExportActivityLog(tenantId)
  const entries = useMemo(
    () => log.data?.pages.flatMap((page) => page.items) ?? [],
    [log.data]
  )
  const venueNames = useMemo(
    () => new Map((options.data?.venues ?? []).map((v) => [v.id, v.name])),
    [options.data]
  )
  const hasActive = Object.values(filters).some((value) => value !== undefined)
  const isLoading = venuePending || (log.isPending && !log.data)
  const failed = !isLoading && log.isError

  return (
    <>
      <PageHeader
        actions={
          <Button
            className="h-9 gap-2 rounded-lg px-3.5 text-[13px] font-medium"
            disabled={!tenantId || !parsed.success || exporting.isPending}
            onClick={() => exporting.mutate(query)}
            type="button"
            variant="outline"
          >
            <Download className="size-4" />
            {exporting.isPending ? "Exporting…" : "Export CSV"}
          </Button>
        }
        description="Who did what, and when. Entries can’t be edited or deleted."
        eyebrow="Manage"
        title="Activity"
      />
      {failed ? (
        <p
          className="flex flex-wrap items-center gap-3 rounded-xl border border-border bg-bad-soft px-4 py-3 text-sm text-bad"
          role="alert"
        >
          {getApiErrorMessage(log.error, "Couldn’t load the activity log.")}
          <Button
            className="h-[30px] rounded-[7px] px-2.5 text-xs font-medium"
            onClick={() => void log.refetch()}
            type="button"
            variant="outline"
          >
            Try again
          </Button>
        </p>
      ) : null}
      <TableCard
        footer={
          log.hasNextPage ? (
            <div className="flex justify-center border-t border-border px-5 py-3">
              <Button
                className="h-[30px] rounded-[7px] px-3 text-xs font-medium"
                disabled={log.isFetchingNextPage}
                onClick={() => void log.fetchNextPage()}
                type="button"
                variant="outline"
              >
                {log.isFetchingNextPage ? "Loading…" : "Load more"}
              </Button>
            </div>
          ) : null
        }
        header={
          <ActivityFiltersBar
            filters={filters}
            hasActive={hasActive}
            onChange={(patch) => setFilters((prev) => ({ ...prev, ...patch }))}
            onClear={() => setFilters({})}
            onRetryOptions={() => void options.refetch()}
            options={options.data}
            optionsFailed={options.isError}
            rangeError={rangeError}
          />
        }
        label="Activity log"
      >
        <ActivityTable
          emptyMessage={
            hasActive
              ? "No activity matches these filters."
              : "No activity has been recorded yet."
          }
          entries={entries}
          hasError={failed}
          isLoading={isLoading}
          timeZone={timeZone}
          venueNames={venueNames}
        />
      </TableCard>
    </>
  )
}

export { ActivityPage }
