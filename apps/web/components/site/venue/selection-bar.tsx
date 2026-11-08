import { PillLink } from "@/components/site/shell/pill-link"

type SelectionBarProps = {
  count: number
  title: string
  /** Phone title; defaults to title. */
  phoneTitle?: string
  detail: string
  /** Formatted total, e.g. "₱1,600". Omit when any price is unknown. */
  total?: string
  onClear: () => void
  href: string
  /** When false the CTA is a disabled "opens soon" button (no reserve flow yet). */
  previewEnabled?: boolean
  /** Phone only: show the bar (with a disabled CTA when nothing is selected). */
  phoneVisible?: boolean
  phoneEmptyTitle?: string
  phoneEmptyDetail?: string
}

const SOON = "Online booking opens soon"

function SelectionBar({
  count,
  title,
  phoneTitle,
  detail,
  total,
  onClear,
  href,
  previewEnabled = false,
  phoneVisible = false,
  phoneEmptyTitle = "No slots selected",
  phoneEmptyDetail = "Tap an available time to start",
}: SelectionBarProps) {
  return (
    <>
      <p aria-live="polite" className="sr-only" role="status">
        {count > 0 ? `${title}. ${detail}` : "No slots selected"}
      </p>
      {count > 0 ? (
        <div className="sticky bottom-4 z-20 -mt-24 hidden justify-center px-4 pb-4 md:flex">
          <div
            className="bg-ink-band text-hero-foreground flex w-full max-w-[980px] flex-wrap items-center gap-4 rounded-3xl py-3.5 pr-3.5 pl-6 shadow-[0_20px_48px] shadow-ink-band/35"
          >
            <span className="flex min-w-0 flex-[1_1_260px] flex-col gap-0.5">
              <span className="text-base font-bold">{title}</span>
              <span className="text-hero-foreground/70 truncate text-[13px]">{detail}</span>
            </span>
            {total ? (
              <span className="flex flex-col items-end">
                <span className="text-hero-foreground/70 text-xs">Total</span>
                <span className="font-heading text-[22px] font-extrabold">{total}</span>
              </span>
            ) : null}
            <button
              className="border-hero-foreground/25 hover:bg-hero-foreground/10 min-h-12 rounded-full border px-4 text-sm font-semibold outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
              onClick={onClear}
              type="button"
            >
              Clear
            </button>
            {previewEnabled ? (
              <PillLink className="min-h-12" href={href} tone="coral">
                Continue to checkout
              </PillLink>
            ) : (
              <button
                className="bg-hero-foreground/15 text-hero-foreground/70 min-h-12 cursor-not-allowed rounded-full px-5 text-sm font-bold"
                disabled
                type="button"
              >
                {SOON}
              </button>
            )}
          </div>
        </div>
      ) : null}
      {phoneVisible ? (
        <div className="bg-card border-border sticky bottom-0 z-20 -mt-[120px] flex flex-col gap-2.5 border-t px-4 pt-3 pb-5 shadow-[0_-10px_30px] shadow-ink/10 md:hidden">
          <div className="flex items-center justify-between gap-3">
            <span className="flex min-w-0 flex-col">
              <span className="text-[15px] font-bold">{count > 0 ? (phoneTitle ?? title) : phoneEmptyTitle}</span>
              <span className="text-muted-foreground truncate text-xs">{count > 0 ? detail : phoneEmptyDetail}</span>
            </span>
            {count > 0 && total ? <span className="font-heading text-xl font-extrabold whitespace-nowrap">{total}</span> : null}
          </div>
          {count > 0 && previewEnabled ? (
            <PillLink href={href} size="lg" tone="coral">
              Continue to checkout
            </PillLink>
          ) : count > 0 ? (
            <button
              className="bg-border text-faint-foreground min-h-[54px] cursor-not-allowed rounded-full text-base font-bold"
              disabled
              type="button"
            >
              {SOON}
            </button>
          ) : (
            <span
              aria-disabled="true"
              className="bg-border text-faint-foreground flex min-h-[54px] items-center justify-center rounded-full text-base font-bold"
            >
              Select a time
            </span>
          )}
        </div>
      ) : null}
    </>
  )
}

export { SelectionBar }
export type { SelectionBarProps }
