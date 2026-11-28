import type { ReactNode } from "react"
import { Button } from "@workspace/ui/components/button"
type SelectionBarProps = {
  count: number
  title: string
  detail: string
  total?: string
  onClear: () => void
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
  onClear,
  onReserve,
  disabled,
  isSubmitting,
  phoneVisible = false,
  option,
}: SelectionBarProps) {
  const action = (
    <Button
      className="min-h-12 rounded-full bg-coral px-5 font-bold text-coral-foreground hover:bg-coral/90"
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
      {count > 0 ? (
        <div className="pointer-events-none fixed inset-x-0 bottom-4 z-20 hidden justify-center px-4 md:flex">
          <div className="pointer-events-auto flex w-full max-w-[980px] flex-wrap items-center gap-4 rounded-3xl bg-ink-band py-3.5 pr-3.5 pl-6 text-hero-foreground shadow-[0_20px_48px] shadow-ink-band/35">
            <span className="flex min-w-0 flex-[1_1_260px] flex-col gap-0.5">
              <span className="text-base font-bold">{title}</span>
              <span className="truncate text-[13px] text-hero-foreground/70">
                {detail}
              </span>
              {option}
            </span>
            {total ? (
              <span className="flex flex-col items-end">
                <span className="text-xs text-hero-foreground/70">Total</span>
                <span className="font-heading text-[22px] font-extrabold">
                  {total}
                </span>
              </span>
            ) : null}
            <Button
              className="min-h-12 rounded-full border-hero-foreground/25 bg-transparent text-hero-foreground hover:bg-hero-foreground/10"
              disabled={isSubmitting}
              onClick={onClear}
              type="button"
              variant="outline"
            >
              Clear
            </Button>
            {action}
          </div>
        </div>
      ) : null}
      {phoneVisible ? (
        <div className="fixed inset-x-0 bottom-0 z-20 flex flex-col gap-2.5 border-t border-border bg-card px-4 pt-3 pb-5 shadow-[0_-10px_30px] shadow-ink/10 md:hidden">
          <div className="flex items-center justify-between gap-3">
            <span className="flex min-w-0 flex-col">
              <span className="text-[15px] font-bold">
                {count ? title : "No slots selected"}
              </span>
              <span className="truncate text-xs text-muted-foreground">
                {count ? detail : "Tap an available time to start"}
              </span>
            </span>
            {count && total ? (
              <span className="font-heading text-xl font-extrabold whitespace-nowrap">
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
