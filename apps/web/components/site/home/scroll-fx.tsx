"use client"

import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useSyncExternalStore,
  type ReactNode,
  type RefObject,
} from "react"
import {
  motion,
  useMotionValue,
  useTransform,
  type MotionValue,
} from "framer-motion"

import { cn } from "@workspace/ui/lib/utils"

/*
 * Scroll-linked motion for the landing. Transforms are tied to scroll with
 * motion values, so nothing re-renders while scrolling. Every component
 * renders its children untouched for reduced motion, and the server HTML is
 * always the final, visible layout.
 */

const subscribeNever = () => () => {}

/** Matches a CSS media query after hydration; false on the server so hydration matches. */
function useMediaQuery(query: string): boolean {
  return useSyncExternalStore(
    (notify) => {
      if (typeof window === "undefined") return subscribeNever()
      const mq = window.matchMedia(query)
      mq.addEventListener("change", notify)
      return () => mq.removeEventListener("change", notify)
    },
    () => window.matchMedia(query).matches,
    () => false
  )
}

/** True at or above the breakpoint after hydration; false on the server so the first paint is the plain layout. */
function useMinWidth(query: string): boolean {
  return useMediaQuery(query)
}

/** True when reduced motion is enabled after hydration; false on the server so hydration matches. */
function usePrefersReducedMotion(): boolean {
  return useMediaQuery("(prefers-reduced-motion: reduce)")
}

/**
 * 0 → 1 as an element scrolls through the viewport. Progress is 0 when the
 * element's top is at `from` (a fraction of the viewport height, 1 = bottom
 * edge) and 1 when its bottom reaches `to` (0 = top edge). It reads the live
 * position on every scroll frame, so late layout shifts can never leave it stale.
 */
function useElementProgress(
  ref: RefObject<HTMLElement | null>,
  from: number,
  to: number
): MotionValue<number> {
  const progress = useMotionValue(0)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    let frame = 0
    const update = () => {
      frame = 0
      const rect = el.getBoundingClientRect()
      const vh = window.innerHeight
      const total = vh * (from - to) + rect.height
      const raw = total > 0 ? (vh * from - rect.top) / total : 0
      progress.set(Math.min(1, Math.max(0, raw)))
    }
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update)
    }
    update()
    window.addEventListener("scroll", schedule, { passive: true })
    window.addEventListener("resize", schedule)
    return () => {
      window.removeEventListener("scroll", schedule)
      window.removeEventListener("resize", schedule)
      if (frame) cancelAnimationFrame(frame)
    }
  }, [ref, from, to, progress])
  return progress
}

/**
 * Drifts its children vertically as the element crosses the viewport.
 * `direction="up"` moves faster than the page (foreground), `"down"` slower (background depth).
 */
function Parallax({
  children,
  className,
  distance = 40,
  direction = "up",
}: {
  children: ReactNode
  className?: string
  /** Max travel in px each way. Keep small on content, larger on decoration. */
  distance?: number
  direction?: "up" | "down"
}) {
  const reduce = usePrefersReducedMotion()
  const ref = useRef<HTMLDivElement>(null)
  const progress = useElementProgress(ref, 1, 0)
  const range =
    direction === "up" ? [distance, -distance] : [-distance, distance]
  const y = useTransform(progress, [0, 1], range)
  return (
    <motion.div
      className={className}
      ref={ref}
      style={reduce ? undefined : { y }}
    >
      {children}
    </motion.div>
  )
}

/** A decorative layer that parallaxes against its section. Put absolutely positioned shapes inside. */
function ParallaxLayer({
  children,
  distance,
  direction,
}: {
  children: ReactNode
  distance: number
  direction: "up" | "down"
}) {
  return (
    <Parallax
      className="pointer-events-none absolute inset-0"
      direction={direction}
      distance={distance}
    >
      {children}
    </Parallax>
  )
}

/** Grows from slightly small to full size as it scrolls up into view. */
function ScrollScale({
  children,
  className,
  from = 0.92,
}: {
  children: ReactNode
  className?: string
  from?: number
}) {
  const reduce = usePrefersReducedMotion()
  const ref = useRef<HTMLDivElement>(null)
  // Done once the bottom edge reaches the screen bottom, which is always reachable near the page end.
  const progress = useElementProgress(ref, 1, 1)
  const scale = useTransform(progress, [0, 1], [from, 1])
  const opacity = useTransform(progress, [0, 0.4], [0.4, 1])
  return (
    <motion.div
      className={className}
      ref={ref}
      style={reduce ? undefined : { scale, opacity }}
    >
      {children}
    </motion.div>
  )
}

/**
 * Big words that slide sideways as you scroll past: two rows in opposite
 * directions. Decorative, so it is hidden from assistive tech.
 */
function ScrollMarquee({
  rows,
  className,
}: {
  rows: readonly [string, string]
  className?: string
}) {
  const reduce = usePrefersReducedMotion()
  const ref = useRef<HTMLDivElement>(null)
  const progress = useElementProgress(ref, 1, 0)
  const left = useTransform(progress, [0, 1], ["8%", "-28%"])
  const right = useTransform(progress, [0, 1], ["-28%", "8%"])
  const repeat = (text: string) => `${text} · `.repeat(6)
  return (
    <div
      aria-hidden="true"
      className={cn("overflow-x-clip py-6 select-none md:py-10", className)}
      ref={ref}
    >
      <motion.p
        className="font-heading text-[clamp(44px,9vw,120px)] leading-[1.05] font-bold tracking-[-0.03em] whitespace-nowrap text-foreground"
        style={reduce ? undefined : { x: left }}
      >
        {repeat(rows[0])}
      </motion.p>
      <motion.p
        className="font-heading text-[clamp(44px,9vw,120px)] leading-[1.05] font-bold tracking-[-0.03em] whitespace-nowrap text-primary"
        style={reduce ? undefined : { x: right }}
      >
        {repeat(rows[1])}
      </motion.p>
    </div>
  )
}

/* ---------- Sticky story: a pinned heading with a progress bar while steps scroll past ---------- */

const StoryContext = createContext<MotionValue<number> | null>(null)

/** Wrap the whole story. Its scroll progress feeds `StoryBar`. */
function ScrollStory({
  children,
  className,
}: {
  children: ReactNode
  className?: string
}) {
  const ref = useRef<HTMLDivElement>(null)
  const progress = useElementProgress(ref, 0.7, 0.6)
  return (
    <StoryContext.Provider value={progress}>
      <div className={className} ref={ref}>
        {children}
      </div>
    </StoryContext.Provider>
  )
}

/** Thin bar that fills as the story scrolls by. Needs a `ScrollStory` ancestor. */
function StoryBar({ className }: { className?: string }) {
  const progress = useContext(StoryContext)
  const reduce = usePrefersReducedMotion()
  if (!progress || reduce) return null
  return (
    <div
      aria-hidden="true"
      className={cn(
        "h-1.5 w-full max-w-60 overflow-hidden rounded-full bg-border",
        className
      )}
    >
      <motion.div
        className="h-full origin-left rounded-full bg-primary"
        style={{ scaleX: progress }}
      />
    </div>
  )
}

/**
 * Dims a step until it reaches the middle of the screen, then brightens it.
 * Only on wide screens, where the heading is pinned beside it.
 */
function ScrollFocus({
  children,
  className,
}: {
  children: ReactNode
  className?: string
}) {
  const reduce = usePrefersReducedMotion()
  const wide = useMinWidth("(min-width: 1024px)")
  const ref = useRef<HTMLDivElement>(null)
  const progress = useElementProgress(ref, 0.9, 0.1)
  const opacity = useTransform(progress, [0, 0.3, 0.7, 1], [0.35, 1, 1, 0.35])
  const x = useTransform(progress, [0, 0.3], [24, 0])
  return (
    <motion.div
      className={className}
      ref={ref}
      style={reduce || !wide ? undefined : { opacity, x }}
    >
      {children}
    </motion.div>
  )
}

export {
  Parallax,
  ParallaxLayer,
  ScrollFocus,
  ScrollMarquee,
  ScrollScale,
  ScrollStory,
  StoryBar,
}
