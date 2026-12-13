"use client"

import { ArrowLeftIcon, ArrowRightIcon } from "lucide-react"
import { AnimatePresence, motion } from "framer-motion"

import { Button } from "@workspace/ui/components/button"
import { cn } from "@workspace/ui/lib/utils"

type ActionBarProps = {
  /** Omit on the first step. */
  onBack?: () => void
  backDisabled?: boolean
  /** Formatted running total; null shows a dash. */
  total: string | null
  hint: string
  ctaLabel: string
  /** Shorter label for phones, where the total needs the room. */
  ctaShortLabel?: string
  onCta: () => void
  ctaDisabled: boolean
  isLoading?: boolean
  loadingText?: string
  className?: string
}

/** Sticky pill at the bottom of the booking flow: back, running total and the step's main action. */
function ActionBar({
  onBack,
  backDisabled = false,
  total,
  hint,
  ctaLabel,
  ctaShortLabel,
  onCta,
  ctaDisabled,
  isLoading = false,
  loadingText,
  className,
}: ActionBarProps) {
  return (
    <div
      className={cn(
        "sticky bottom-[max(1rem,env(safe-area-inset-bottom))] z-20 flex items-center gap-3 rounded-[28px] border border-border bg-card p-2 pl-3 shadow-[0_18px_40px_-18px] shadow-brand-ink/40 sm:gap-4 sm:rounded-full sm:pl-5",
        className
      )}
    >
      {onBack ? (
        <Button
          className="min-h-11 shrink-0 rounded-full px-3 sm:px-4"
          disabled={backDisabled}
          onClick={onBack}
          type="button"
          variant="outline"
        >
          <ArrowLeftIcon aria-hidden="true" data-icon="inline-start" />
          <span className="sr-only sm:not-sr-only">Back</span>
        </Button>
      ) : null}
      <div className="min-w-0 flex-1">
        <div className="relative h-7 overflow-hidden font-heading text-[22px] leading-7 font-semibold tabular-nums">
          <AnimatePresence initial={false} mode="popLayout">
            <motion.span
              animate={{ y: 0, opacity: 1 }}
              className="block truncate"
              exit={{ y: -14, opacity: 0 }}
              initial={{ y: 14, opacity: 0 }}
              key={total ?? "none"}
              transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            >
              {total ?? "—"}
            </motion.span>
          </AnimatePresence>
        </div>
        <p className="hidden truncate text-xs text-muted-foreground sm:block">{hint}</p>
      </div>
      <Button
        className="min-h-12 shrink-0 gap-3 rounded-full py-1.5 pr-1.5 pl-5 font-semibold"
        disabled={ctaDisabled}
        isLoading={isLoading}
        loadingText={loadingText}
        onClick={onCta}
        type="button"
      >
        <span className="sm:hidden">{ctaShortLabel ?? ctaLabel}</span>
        <span className="hidden sm:inline">{ctaLabel}</span>
        <span
          aria-hidden="true"
          className="flex size-9 items-center justify-center rounded-full bg-ball text-ball-foreground"
          data-icon="inline-end"
        >
          <ArrowRightIcon className="size-4" />
        </span>
      </Button>
    </div>
  )
}

export { ActionBar }
export type { ActionBarProps }
