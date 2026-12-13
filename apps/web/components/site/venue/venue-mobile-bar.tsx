"use client"

import { AnimatePresence, motion } from "framer-motion"
import { ArrowDownIcon } from "lucide-react"

import { Button } from "@workspace/ui/components/button"

/**
 * Phone shortcut to the booking steps. It shows only while they are off screen;
 * once they are in view their own action bar takes over.
 */
function VenueMobileBar({
  visible,
  caption,
  amount,
  label,
  onPress,
}: {
  visible: boolean
  caption: string
  amount: string | null
  label: string
  onPress: () => void
}) {
  return (
    <AnimatePresence>
      {visible ? (
        <motion.div
          animate={{ y: 0, opacity: 1 }}
          className="fixed inset-x-0 bottom-0 z-20 border-t border-border bg-background px-4 pt-3 pb-[max(env(safe-area-inset-bottom),12px)] lg:hidden"
          exit={{ y: "100%", opacity: 0 }}
          initial={{ y: "100%", opacity: 0 }}
          transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
        >
          <div className="mx-auto flex max-w-[1280px] items-center justify-between gap-4">
            <div className="grid min-w-0">
              <span className="truncate text-xs text-muted-foreground">
                {caption}
              </span>
              {amount ? (
                <span className="font-heading text-2xl font-semibold tabular-nums">
                  {amount}
                </span>
              ) : null}
            </div>
            <Button
              className="h-14 shrink-0 gap-3 rounded-full pr-2 pl-6 text-base font-semibold"
              onClick={onPress}
              type="button"
            >
              {label}
              <span
                aria-hidden="true"
                className="flex size-10 items-center justify-center rounded-full bg-ball text-ball-foreground"
              >
                <ArrowDownIcon className="size-[18px]" />
              </span>
            </Button>
          </div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  )
}

export { VenueMobileBar }
