"use client"

import {
  createElement,
  useLayoutEffect,
  useRef,
  type HTMLAttributes,
  type ReactNode,
} from "react"

/*
 * Scroll reveal as progressive enhancement. The server always renders content
 * visible. On mount, only elements that start below the viewport get
 * data-reveal="hidden" (before paint), and one shared IntersectionObserver
 * flips them to "shown" once. Styles live in globals.css and apply only with
 * prefers-reduced-motion: no-preference.
 */

const STAGGER_MS = 70
/** The last item of a batch starts at most this long after the first. */
const STAGGER_CAP_MS = 350

const pending = new Set<HTMLElement>()
let observer: IntersectionObserver | null = null
let frame = 0

function byDocumentOrder(a: HTMLElement, b: HTMLElement): number {
  return a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING
    ? -1
    : 1
}

function show(elements: HTMLElement[]) {
  // Only elements in view take part in the stagger; ones already above it show at once.
  let step = 0
  elements.sort(byDocumentOrder).forEach((el) => {
    pending.delete(el)
    observer?.unobserve(el)
    const delay =
      el.getBoundingClientRect().top < 0
        ? 0
        : Math.min(step++ * STAGGER_MS, STAGGER_CAP_MS)
    el.style.setProperty("--reveal-delay", `${delay}ms`)
    el.dataset.reveal = "shown"
  })
  if (pending.size === 0) stop()
}

/** At the end of the page the shrunk root margin may never reach the last blocks. */
function atPageEnd(): boolean {
  return (
    window.scrollY + window.innerHeight >=
    document.documentElement.scrollHeight - 2
  )
}

/** Reveal everything whose top is above `limit` (px from the viewport top). */
function sweep(limit: number) {
  const bottom = atPageEnd() ? window.innerHeight : limit
  show([...pending].filter((el) => el.getBoundingClientRect().top < bottom))
}

/** Fast scrolls can skip past an element without it ever intersecting. */
function onScroll() {
  if (frame) return
  frame = requestAnimationFrame(() => {
    frame = 0
    sweep(0)
  })
}

/** Anchor jumps and back/forward restores: reveal anything in or above view. */
function onJump() {
  sweep(window.innerHeight)
}

/** Keyboard focus must never land on something invisible. */
function onFocusIn(event: FocusEvent) {
  const target = event.target
  if (!(target instanceof Element)) return
  const hidden = target.closest<HTMLElement>('[data-reveal="hidden"]')
  if (hidden) show([hidden])
}

function start(): IntersectionObserver {
  if (observer) return observer
  observer = new IntersectionObserver(
    (entries) =>
      show(
        entries
          .filter((entry) => entry.isIntersecting)
          .map((entry) => entry.target as HTMLElement)
      ),
    // threshold 0 so elements taller than the viewport still trigger.
    { rootMargin: "0px 0px -8% 0px", threshold: 0 }
  )
  window.addEventListener("scroll", onScroll, { passive: true })
  window.addEventListener("hashchange", onJump)
  window.addEventListener("pageshow", onJump)
  document.addEventListener("focusin", onFocusIn)
  return observer
}

function stop() {
  observer?.disconnect()
  observer = null
  if (frame) cancelAnimationFrame(frame)
  frame = 0
  window.removeEventListener("scroll", onScroll)
  window.removeEventListener("hashchange", onJump)
  window.removeEventListener("pageshow", onJump)
  document.removeEventListener("focusin", onFocusIn)
}

function canHide(): boolean {
  return (
    typeof IntersectionObserver !== "undefined" &&
    !window.matchMedia("(prefers-reduced-motion: reduce)").matches
  )
}

/** Hides `ref` before paint if it starts below the viewport, then reveals it once on scroll. */
function useReveal<T extends HTMLElement>() {
  const ref = useRef<T>(null)
  useLayoutEffect(() => {
    const el = ref.current
    if (!el || !canHide()) return
    if (el.getBoundingClientRect().top < window.innerHeight) return
    el.dataset.reveal = "hidden"
    pending.add(el)
    start().observe(el)
    return () => {
      if (!pending.has(el)) return
      pending.delete(el)
      observer?.unobserve(el)
      delete el.dataset.reveal
      if (pending.size === 0) stop()
    }
  }, [])
  return ref
}

type RevealProps = HTMLAttributes<HTMLElement> & {
  as?: "div" | "li" | "h2"
  /**
   * up: fade and rise (default). fade: opacity only. scale: rise with a slight scale.
   * left / right: slide in sideways from md up (phones rise instead, so nothing overhangs the screen).
   */
  variant?: "up" | "fade" | "scale" | "left" | "right"
  children: ReactNode
}

function Reveal({ as = "div", variant = "up", ...props }: RevealProps) {
  const ref = useReveal<HTMLElement>()
  return createElement(as, {
    ...props,
    ref,
    "data-reveal-variant": variant === "up" ? undefined : variant,
  })
}

export { Reveal }
