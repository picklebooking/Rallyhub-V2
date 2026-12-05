"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import type { KeyboardEvent } from "react"
import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react"

import { Button } from "@workspace/ui/components/button"

/** Scroll state and handlers for a horizontal snap rail. `deps` re-measures when the content changes. */
function useSnapRail(deps: readonly unknown[]) {
  const railRef = useRef<HTMLDivElement>(null)
  const [canPrev, setCanPrev] = useState(false)
  const [canNext, setCanNext] = useState(true)

  const update = useCallback(() => {
    const rail = railRef.current
    if (!rail) return
    setCanPrev(rail.scrollLeft > 1)
    setCanNext(rail.scrollLeft + rail.clientWidth < rail.scrollWidth - 1)
  }, [])

  useEffect(() => {
    const rail = railRef.current
    if (!rail) return
    update()
    const observer = new ResizeObserver(update)
    observer.observe(rail)
    return () => observer.disconnect()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [update, ...deps])

  const scrollRail = useCallback((direction: -1 | 1) => {
    const rail = railRef.current
    if (!rail) return
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    rail.scrollBy({
      left: direction * rail.clientWidth * 0.8,
      behavior: reduce ? "auto" : "smooth",
    })
  }, [])

  const onKeyDown = useCallback(
    (event: KeyboardEvent<HTMLDivElement>) => {
      if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return
      event.preventDefault()
      scrollRail(event.key === "ArrowRight" ? 1 : -1)
    },
    [scrollRail]
  )

  return { railRef, canPrev, canNext, update, scrollRail, onKeyDown }
}

/** Previous and next buttons, desktop only. */
function RailButtons({
  label,
  canPrev,
  canNext,
  onScroll,
}: {
  label: string
  canPrev: boolean
  canNext: boolean
  onScroll: (direction: -1 | 1) => void
}) {
  return (
    <div className="hidden gap-2 md:flex">
      <Button
        aria-label={`Previous ${label}`}
        className="size-11 rounded-[14px]"
        disabled={!canPrev}
        onClick={() => onScroll(-1)}
        size="icon"
        type="button"
        variant="outline"
      >
        <ChevronLeftIcon aria-hidden="true" className="size-5" />
      </Button>
      <Button
        aria-label={`Next ${label}`}
        className="size-11 rounded-[14px]"
        disabled={!canNext}
        onClick={() => onScroll(1)}
        size="icon"
        type="button"
        variant="outline"
      >
        <ChevronRightIcon aria-hidden="true" className="size-5" />
      </Button>
    </div>
  )
}

const RAIL_CLASS =
  "-mx-4 flex snap-x snap-mandatory scroll-px-4 gap-3.5 overflow-x-auto px-4 pt-1 pb-4 outline-none [scrollbar-color:var(--border)_transparent] [scrollbar-width:thin] focus-visible:ring-3 focus-visible:ring-ring/50 min-[1344px]:mx-0 min-[1344px]:scroll-px-0 min-[1344px]:px-0 md:-mx-8 md:scroll-px-8 md:px-8 [&>*]:shrink-0 [&>*]:basis-[min(82%,320px)] [&>*]:snap-start"

export { RAIL_CLASS, RailButtons, useSnapRail }
