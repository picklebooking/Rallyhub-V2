import { CircleAlertIcon } from "lucide-react"

import { Button } from "@workspace/ui/components/button"
import { Skeleton } from "@workspace/ui/components/skeleton"
import { cn } from "@workspace/ui/lib/utils"

import { BTN_OUTLINE } from "@/components/venue-admin/overview/button-styles"
import { SectionCard } from "@/components/venue-admin/ui"
import { getApiErrorMessage } from "@/lib/api/api-error"

function SectionError({
  title,
  error,
  onRetry,
}: {
  title: string
  error: unknown
  onRetry: () => void
}): React.JSX.Element {
  return (
    <SectionCard
      className="flex flex-wrap items-center gap-x-4 gap-y-3 px-5 py-4"
      role="alert"
    >
      <span
        aria-hidden="true"
        className="grid size-8 shrink-0 place-items-center rounded-lg bg-bad-soft text-bad"
      >
        <CircleAlertIcon className="size-[18px]" />
      </span>
      <div className="min-w-0 flex-[1_1_16rem]">
        <p className="font-semibold">{title}</p>
        <p className="text-[13px] text-muted-foreground">
          {getApiErrorMessage(error, "Try again in a moment.")}
        </p>
      </div>
      <Button
        className={BTN_OUTLINE}
        onClick={onRetry}
        type="button"
        variant="outline"
      >
        Try again
      </Button>
    </SectionCard>
  )
}

function SectionSkeleton({
  label,
  className,
}: {
  label: string
  className?: string
}): React.JSX.Element {
  return (
    <Skeleton
      aria-label={label}
      className={cn("w-full rounded-xl", className)}
      role="status"
    />
  )
}

export { SectionError, SectionSkeleton }
