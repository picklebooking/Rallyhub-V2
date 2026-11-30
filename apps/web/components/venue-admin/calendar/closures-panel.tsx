"use client"

import {
  CalendarOffIcon,
  EllipsisIcon,
  PencilIcon,
  PlusIcon,
  Trash2Icon,
} from "lucide-react"
import type { VenueClosure } from "@workspace/shared"

import { Button } from "@workspace/ui/components/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@workspace/ui/components/dropdown-menu"
import { Skeleton } from "@workspace/ui/components/skeleton"

import {
  IconTile,
  ListRow,
  SectionCard,
  SectionHeader,
  StatusChip,
} from "@/components/venue-admin/ui"
import { getApiErrorMessage } from "@/lib/api/api-error"

import {
  closureTitle,
  closureTone,
  closureWhen,
  isActive,
} from "./closure-view"

type ClosuresPanelProps = {
  closures: VenueClosure[] | undefined
  isPending: boolean
  error: unknown
  onRetry: () => void
  courtNames: ReadonlyMap<string, string>
  timezone: string | undefined
  now: Date | null
  today: string | null
  onAdd: () => void
  onEdit: (closure: VenueClosure) => void
  onDelete: (closure: VenueClosure) => void
}

function PanelMessage({
  children,
  role,
}: {
  children: React.ReactNode
  role?: "alert"
}): React.JSX.Element {
  return (
    <div
      className="flex flex-wrap items-center gap-3 px-5 py-[13px] text-[12.5px] text-muted-foreground"
      role={role}
    >
      {children}
    </div>
  )
}

function ClosuresPanel({
  closures,
  isPending,
  error,
  onRetry,
  courtNames,
  timezone,
  now,
  today,
  onAdd,
  onEdit,
  onDelete,
}: ClosuresPanelProps): React.JSX.Element {
  const upcoming = (closures ?? [])
    .filter((c) => now === null || new Date(c.endsAt) > now)
    .sort((a, b) => a.startsAt.localeCompare(b.startsAt))

  return (
    <SectionCard aria-labelledby="closures-heading">
      <SectionHeader
        actions={
          <Button
            className="h-[30px] gap-2 rounded-[7px] px-2.5 text-xs font-medium"
            onClick={onAdd}
            type="button"
            variant="outline"
          >
            <PlusIcon aria-hidden="true" className="size-4" />
            Add
          </Button>
        }
        description="Courts or the whole venue"
        id="closures-heading"
        title="Closures"
      />
      {isPending ? (
        <div className="space-y-3 px-5 py-4" role="status">
          <span className="sr-only">Loading closures…</span>
          <Skeleton className="h-9 w-full" />
          <Skeleton className="h-9 w-full" />
        </div>
      ) : error && !closures ? (
        <PanelMessage role="alert">
          {getApiErrorMessage(error, "Couldn’t load closures.")}
          <Button
            className="h-[30px] rounded-[7px] text-xs font-medium"
            onClick={onRetry}
            type="button"
            variant="outline"
          >
            Try again
          </Button>
        </PanelMessage>
      ) : upcoming.length === 0 ? (
        <PanelMessage>No upcoming closures.</PanelMessage>
      ) : (
        upcoming.map((closure) => {
          const title = closureTitle(closure, courtNames)
          return (
            <ListRow
              key={closure.id}
              leading={
                <IconTile tone={closureTone(closure, now, today)}>
                  <CalendarOffIcon className="size-[15px]" />
                </IconTile>
              }
              subtitle={closureWhen(closure, today, timezone ?? "UTC")}
              title={title}
              trailing={
                <>
                  {now && isActive(closure, now) ? (
                    <StatusChip tone="bad">Now</StatusChip>
                  ) : null}
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button
                        aria-label={`More options for ${title}`}
                        className="size-7 rounded-lg border-0"
                        size="icon"
                        type="button"
                        variant="ghost"
                      >
                        <EllipsisIcon className="size-[15px]" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent
                      align="end"
                      className="site-theme font-workspace"
                    >
                      <DropdownMenuItem onSelect={() => onEdit(closure)}>
                        <PencilIcon /> Edit
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        onSelect={() => onDelete(closure)}
                        variant="destructive"
                      >
                        <Trash2Icon /> Remove
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </>
              }
            />
          )
        })
      )}
    </SectionCard>
  )
}

export { ClosuresPanel }
