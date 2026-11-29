"use client"

import { useSyncExternalStore, type MouseEvent } from "react"

import { cn } from "@workspace/ui/lib/utils"

const STORAGE_KEY = "rallyhub-site-theme"
const EVENT = "rallyhub-site-theme-change"

function subscribe(onChange: () => void) {
  window.addEventListener(EVENT, onChange)
  return () => window.removeEventListener(EVENT, onChange)
}

function isDark() {
  return document.documentElement.classList.contains("dark")
}

/**
 * Light/dark switch for the public site. Light by default; an explicit choice is remembered.
 * The change is revealed as a circle growing from the click point (View Transitions API),
 * and falls back to an instant swap where that is unsupported or motion is reduced.
 */
function ThemeToggle({ className }: { className?: string }) {
  const dark = useSyncExternalStore(subscribe, isDark, () => false)

  function toggle(event: MouseEvent<HTMLButtonElement>) {
    const root = document.documentElement
    const next = !isDark()
    const flip = () => {
      root.classList.toggle("dark", next)
      try {
        localStorage.setItem(STORAGE_KEY, next ? "dark" : "light")
      } catch {
        /* storage can be blocked; the choice just won't persist */
      }
      window.dispatchEvent(new Event(EVENT))
    }

    if (
      !document.startViewTransition ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      flip()
      return
    }

    const rect = event.currentTarget.getBoundingClientRect()
    const x = event.clientX || rect.left + rect.width / 2
    const y = event.clientY || rect.top + rect.height / 2
    const radius = Math.hypot(
      Math.max(x, window.innerWidth - x),
      Math.max(y, window.innerHeight - y)
    )
    const transition = document.startViewTransition(flip)
    transition.finished.catch(() => {})
    transition.updateCallbackDone.catch(() => {})
    transition.ready
      .then(() =>
        root.animate(
          {
            clipPath: [
              `circle(0px at ${x}px ${y}px)`,
              `circle(${radius}px at ${x}px ${y}px)`,
            ],
          },
          {
            duration: 700,
            easing: "cubic-bezier(.22,1,.36,1)",
            pseudoElement: "::view-transition-new(root)",
          }
        )
      )
      .catch(() => {})
  }

  return (
    <button
      aria-label={dark ? "Switch to light mode" : "Switch to dark mode"}
      aria-pressed={dark}
      className={cn(
        "flex size-11 items-center justify-center rounded-full border border-border bg-card text-foreground outline-none transition-colors hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50",
        className
      )}
      onClick={toggle}
      type="button"
    >
      <svg
        aria-hidden="true"
        className={cn(
          "block size-[18px] transition-transform duration-[400ms] ease-out motion-reduce:transition-none",
          dark && "rotate-180"
        )}
        viewBox="0 0 24 24"
      >
        <circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" strokeWidth="1.5" />
        <circle
          className="transition-[clip-path] duration-[400ms] ease-out motion-reduce:transition-none"
          cx="12"
          cy="12"
          fill="currentColor"
          r="9"
          style={{ clipPath: dark ? "inset(0 0 0 0)" : "inset(0 50% 0 0)" }}
        />
      </svg>
    </button>
  )
}

export { ThemeToggle }
