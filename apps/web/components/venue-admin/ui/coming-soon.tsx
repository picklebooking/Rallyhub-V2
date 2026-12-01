"use client"

import { useEffect, useRef, useState } from "react"
import type { ReactNode } from "react"

import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@workspace/ui/components/tooltip"
import { cn } from "@workspace/ui/lib/utils"

/** How long the tooltip stays after a click or tap, where there is no hover to hold it. */
const CLOSE_AFTER_MS = 1600

type ComingSoonProps = {
  /** The designed control or block that has no backend yet. It is wrapped, not replaced. */
  children: ReactNode
  /** Fill the row instead of hugging the control. */
  block?: boolean
  side?: "top" | "right" | "bottom" | "left"
  className?: string
}

/**
 * Wraps an unbacked control so hover, keyboard focus, click and tap show a
 * "Coming soon" tooltip. Use it instead of a badge. Pointer events on the
 * wrapped control are turned off so a disabled button still reaches the
 * wrapper. Never wrap something that works.
 */
function ComingSoon({
  children,
  block = false,
  side = "top",
  className,
}: ComingSoonProps): React.JSX.Element {
  const [open, setOpen] = useState(false)
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)

  useEffect(() => () => clearTimeout(timer.current), [])

  const reveal = (): void => {
    clearTimeout(timer.current)
    setOpen(true)
    timer.current = setTimeout(() => setOpen(false), CLOSE_AFTER_MS)
  }

  const Wrapper = block ? "div" : "span"

  return (
    <TooltipProvider>
      <Tooltip
        onOpenChange={(next) => {
          clearTimeout(timer.current)
          setOpen(next)
        }}
        open={open}
      >
        <TooltipTrigger asChild>
          <Wrapper
            className={cn(
              block ? "flex" : "inline-flex",
              "cursor-not-allowed rounded-lg outline-none focus-visible:ring-3 focus-visible:ring-ring/40 [&>*]:pointer-events-none",
              className
            )}
            onClick={(event) => {
              // Radix closes the tooltip on click; keep it open instead.
              event.preventDefault()
              reveal()
            }}
            onKeyDown={(event) => {
              if (event.key === "Enter" || event.key === " ") {
                event.preventDefault()
                reveal()
              }
            }}
            role="group"
            tabIndex={0}
          >
            {children}
            <span className="sr-only">Coming soon</span>
          </Wrapper>
        </TooltipTrigger>
        <TooltipContent side={side} sideOffset={6}>
          Coming soon
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  )
}

export { ComingSoon }
