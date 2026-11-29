import type { ReactNode } from "react"
import { Button } from "@workspace/ui/components/button"
type SelectionBarProps = {
  count: number
  title: string
  detail: string
  total?: string
  onReserve: () => void
  disabled: boolean
  isSubmitting: boolean
  phoneVisible?: boolean
  option?: ReactNode
}
function SelectionBar({
  count,
  title,
  detail,
  total,
  onReserve,
  disabled,
  isSubmitting,
  phoneVisible = false,
  option,
}: SelectionBarProps) {
  const action = (
    <Button
      className="min-h-12 rounded-full bg-ball px-5 font-semibold text-ball-foreground hover:bg-ball/90"
      disabled={disabled}
      isLoading={isSubmitting}
      loadingText="Reserving…"
      onClick={onReserve}
      type="button"
    >
      Reserve
    </Button>
  )
  return (
    <>
      <p aria-live="polite" className="sr-only" role="status">
        {count > 0 ? `${title}. ${detail}` : "No slots selected"}
      </p>
      {phoneVisible ? (
        <div className="fixed inset-x-0 bottom-0 z-20 flex flex-col gap-2.5 border-t border-border bg-card px-4 pt-3 pb-5 shadow-[0_-10px_30px] shadow-ink/10 md:hidden">
          <div className="flex items-center justify-between gap-3">
            <span className="flex min-w-0 flex-col">
              <span className="text-[15px] font-semibold">
                {count ? title : "No slots selected"}
              </span>
              <span className="truncate text-xs text-muted-foreground">
                {count ? detail : "Tap an available time to start"}
              </span>
            </span>
            {count && total ? (
              <span className="font-heading text-xl font-semibold whitespace-nowrap">
                {total}
              </span>
            ) : null}
          </div>
          {option}
          {action}
        </div>
      ) : null}
    </>
  )
}
export { SelectionBar }
export type { SelectionBarProps }
