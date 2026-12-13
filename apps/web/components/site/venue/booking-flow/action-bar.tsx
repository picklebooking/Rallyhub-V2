"use client"

import { ArrowLeftIcon, ArrowRightIcon } from "lucide-react"
import { AnimatePresence, motion } from "framer-motion"

import { Button } from "@workspace/ui/components/button"
import { cn } from "@workspace/ui/lib/utils"

const EASE = [0.22, 1, 0.36, 1] as const

type StepActions = {
  /** Omit on the first step. */
  onBack?: () => void
  backDisabled?: boolean
  /** One line under the total or the button: what is picked, or what is missing. */
  hint: string
  ctaLabel: string
  onCta: () => void
  ctaDisabled: boolean
  isLoading?: boolean
  loadingText?: string
}

// A blocked button reads as plain and quiet, not as a faded version of the real one.
const CTA =
  "h-13 gap-3 rounded-full text-base font-semibold disabled:bg-muted disabled:text-muted-foreground disabled:opacity-100"

function Cta({
  ctaLabel,
  onCta,
  ctaDisabled,
  isLoading = false,
  loadingText,
  className,
}: StepActions & { className?: string }) {
  return (
    <Button
      className={cn(CTA, className)}
      disabled={ctaDisabled}
      isLoading={isLoading}
      loadingText={loadingText}
      onClick={onCta}
      type="button"
    >
      {ctaLabel}
      <ArrowRightIcon
        aria-hidden="true"
        className="size-[18px]"
        data-icon="inline-end"
      />
    </Button>
  )
}

function BackButton({
  onBack,
  backDisabled,
  className,
}: StepActions & { className?: string }) {
  if (!onBack) return null
  return (
    <Button
      className={cn("size-13 shrink-0 rounded-full", className)}
      disabled={backDisabled}
      onClick={onBack}
      size="icon"
      type="button"
      variant="outline"
    >
      <ArrowLeftIcon aria-hidden="true" />
      <span className="sr-only">Back</span>
    </Button>
  )
}

/** Phone and tablet: slides up from the bottom once there is something to act on. */
function ActionBar({
  total,
  ...actions
}: StepActions & { total: string | null }) {
  return (
    <motion.div
      animate={{ y: 0, opacity: 1 }}
      className="sticky bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-20 flex items-center gap-3 rounded-3xl border border-border bg-card p-3 shadow-[0_16px_36px_-20px] shadow-brand-ink/45 lg:hidden"
      exit={{ y: 24, opacity: 0 }}
      initial={{ y: 24, opacity: 0 }}
      transition={{ duration: 0.3, ease: EASE }}
    >
      <BackButton {...actions} />
      <div className="min-w-0 flex-1 pl-1">
        <div className="relative h-7 overflow-hidden font-heading text-[22px] leading-7 font-semibold tabular-nums">
          <AnimatePresence initial={false} mode="popLayout">
            <motion.span
              animate={{ y: 0, opacity: 1 }}
              className="block truncate"
              exit={{ y: -14, opacity: 0 }}
              initial={{ y: 14, opacity: 0 }}
              key={total ?? "none"}
              transition={{ duration: 0.28, ease: EASE }}
            >
              {total}
            </motion.span>
          </AnimatePresence>
        </div>
        <p className="truncate text-xs text-muted-foreground">{actions.hint}</p>
      </div>
      <Cta {...actions} className="shrink-0 px-6" />
    </motion.div>
  )
}

/** Wide screens: the step's actions live at the foot of the booking summary. */
function SummaryActions(actions: StepActions) {
  return (
    <div className="hidden gap-2 lg:grid">
      <div className="flex gap-2">
        <BackButton {...actions} />
        <Cta {...actions} className="flex-1" />
      </div>
      <p className="text-center text-[13px] text-muted-foreground">
        {actions.hint}
      </p>
    </div>
  )
}

export { ActionBar, SummaryActions }
export type { StepActions }
