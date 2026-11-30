import { RiErrorWarningLine, RiInformationLine } from "@remixicon/react"

import { Button } from "@workspace/ui/components/button"
import { Skeleton } from "@workspace/ui/components/skeleton"

import { getApiErrorMessage } from "@/lib/api/api-error"

/** The heading every overview section shares. */
function SectionHeading({
  id,
  title,
  note,
  action,
}: {
  id: string
  title: string
  note?: React.ReactNode
  action?: React.ReactNode
}) {
  return (
    <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
      <div className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5">
        <h2
          className="font-heading text-xl font-semibold tracking-[-0.02em]"
          id={id}
        >
          {title}
        </h2>
        {note ? (
          <span className="text-sm text-muted-foreground">{note}</span>
        ) : null}
      </div>
      {action}
    </div>
  )
}

function SectionError({
  title,
  error,
  onRetry,
}: {
  title: string
  error: unknown
  onRetry: () => void
}) {
  return (
    <div
      className="flex flex-wrap items-center gap-x-4 gap-y-3 rounded-[24px] border border-border bg-card p-5 md:p-6"
      role="alert"
    >
      <span className="grid size-10 shrink-0 place-items-center rounded-full bg-closed/10 text-closed">
        <RiErrorWarningLine aria-hidden="true" className="size-5" />
      </span>
      <div className="min-w-0 flex-[1_1_16rem]">
        <p className="font-semibold">{title}</p>
        <p className="text-sm text-muted-foreground">
          {getApiErrorMessage(error, "Try again in a moment.")}
        </p>
      </div>
      <Button
        className="min-h-11 rounded-full px-5"
        onClick={onRetry}
        type="button"
        variant="outline"
      >
        Try again
      </Button>
    </div>
  )
}

function SectionNote({
  title,
  children,
}: {
  title: string
  children: React.ReactNode
}) {
  return (
    <div className="flex items-start gap-3 rounded-[24px] border border-border bg-card p-5 md:p-6">
      <span className="grid size-10 shrink-0 place-items-center rounded-full bg-blue-soft text-blue-soft-foreground">
        <RiInformationLine aria-hidden="true" className="size-5" />
      </span>
      <div className="min-w-0">
        <p className="font-semibold">{title}</p>
        <p className="text-sm text-muted-foreground">{children}</p>
      </div>
    </div>
  )
}

function SectionSkeleton({
  label,
  className,
}: {
  label: string
  className: string
}) {
  return (
    <Skeleton
      aria-label={label}
      className={`w-full rounded-[24px] ${className}`}
      role="status"
    />
  )
}

export { SectionError, SectionHeading, SectionNote, SectionSkeleton }
