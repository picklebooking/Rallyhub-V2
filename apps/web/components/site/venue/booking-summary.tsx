import type { ReactNode } from "react"

import { Button } from "@workspace/ui/components/button"

import { formatPrice } from "@/lib/booking/money"

type BookingSummaryProps = {
  count: number
  title: string
  detail: string
  total?: string
  fromPrice: string | null
  onClear: () => void
  onReserve: () => void
  disabled: boolean
  isSubmitting: boolean
  option?: ReactNode
}

/** Desktop booking card: sticks beside the availability grid and fills in as slots are picked. */
function BookingSummary({
  count,
  title,
  detail,
  total,
  fromPrice,
  onClear,
  onReserve,
  disabled,
  isSubmitting,
  option,
}: BookingSummaryProps) {
  return (
    <div className="grid gap-5 rounded-[28px] border border-border bg-card p-6">
      <div>
        <h2 className="font-heading text-2xl font-semibold tracking-[-0.02em]">
          Your booking
        </h2>
        {fromPrice !== null ? (
          <p className="mt-1 text-sm text-muted-foreground">
            Starts from{" "}
            <b className="text-foreground">{formatPrice(fromPrice)}</b>/hr
          </p>
        ) : null}
      </div>
      <div aria-live="polite" className="grid min-h-[84px] content-start gap-2" role="status">
        {count > 0 ? (
          <div className="rh-fade grid gap-1 rounded-2xl bg-muted p-4">
            <span className="text-[15px] font-semibold">{title}</span>
            <span className="text-[13px] text-muted-foreground">{detail}</span>
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">
            Tap an available time in the grid to start.
          </p>
        )}
      </div>
      {option}
      <div className="flex items-baseline justify-between border-t border-border pt-4">
        <span className="text-sm text-muted-foreground">Total</span>
        <span className="font-heading text-[28px] font-semibold tracking-[-0.02em]">
          {count > 0 && total ? total : "—"}
        </span>
      </div>
      <Button
        className="min-h-12 w-full rounded-full bg-ball font-semibold text-ball-foreground transition-colors hover:bg-ball/90"
        disabled={disabled || count === 0}
        isLoading={isSubmitting}
        loadingText="Reserving…"
        onClick={onReserve}
        type="button"
      >
        Reserve
      </Button>
      {count > 0 ? (
        <button
          className="text-sm font-semibold text-muted-foreground underline-offset-4 outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/50 disabled:opacity-50"
          disabled={isSubmitting}
          onClick={onClear}
          type="button"
        >
          Clear selection
        </button>
      ) : null}
    </div>
  )
}

export { BookingSummary }
