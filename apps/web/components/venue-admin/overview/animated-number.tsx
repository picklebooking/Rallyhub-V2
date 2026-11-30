"use client"

import { useEffect, useRef, useState } from "react"

import { useReducedMotion } from "@/hooks/use-reduced-motion"

/**
 * A number that counts to its new value when it changes. The text is written
 * straight to the DOM during the count, so React never re-renders each frame.
 * Pass a stable `format` (module-level).
 */
function AnimatedNumber({
  value,
  format,
}: {
  value: number
  format: (n: number) => string
}) {
  const [initial] = useState(() => format(value))
  const ref = useRef<HTMLSpanElement>(null)
  const shown = useRef(value)
  const reduced = useReducedMotion()

  useEffect(() => {
    const el = ref.current
    if (!el || shown.current === value) return
    if (reduced) {
      el.textContent = format(value)
      shown.current = value
      return
    }
    const from = shown.current
    const startedAt = performance.now()
    let frame = 0
    const step = (time: number) => {
      const t = Math.min(1, (time - startedAt) / 650)
      const eased = 1 - Math.pow(1 - t, 3)
      shown.current = t === 1 ? value : from + (value - from) * eased
      el.textContent = format(shown.current)
      if (t < 1) frame = requestAnimationFrame(step)
    }
    frame = requestAnimationFrame(step)
    return () => cancelAnimationFrame(frame)
  }, [value, format, reduced])

  return <span ref={ref}>{initial}</span>
}

export { AnimatedNumber }
