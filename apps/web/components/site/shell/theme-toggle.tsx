"use client"

import { useEffect, useSyncExternalStore, type MouseEvent } from "react"
import { MonitorIcon, MoonIcon, SunIcon } from "lucide-react"

import { cn } from "@workspace/ui/lib/utils"

const STORAGE_KEY = "rallyhub-site-theme"
const EVENT = "rallyhub-site-theme-change"

type ThemeMode = "light" | "dark" | "auto"

/**
 * Subscribes to theme change events on the current window and across browser tabs.
 *
 * History: 
 * - Applied enhancement where if a user has two tabs open and switches themes in Tab A, Tab B won't update.
 *
 * @param   {() => void} onChange A callback function.
 * @returns {() => void} Cleanup function to remove event listeners.
 */
function subscribe(onChange: () => void): () => void {
  const onStorage = (event: StorageEvent) => {
    if (event.key !== STORAGE_KEY) return
    document.documentElement.classList.toggle("dark", resolveDark(readMode()))
    onChange()
  }
  window.addEventListener(EVENT, onChange)
  window.addEventListener("storage", onStorage)
  return () => {
    window.removeEventListener(EVENT, onChange)
    window.removeEventListener("storage", onStorage)
  }
}

function isDark() {
  return document.documentElement.classList.contains("dark")
}

function readMode(): ThemeMode {
  try {
    const stored = localStorage.getItem(STORAGE_KEY)
    return stored === "light" || stored === "dark" || stored === "auto"
      ? stored
      : "auto"
  } catch {
    return "auto"
  }
}

function resolveDark(mode: ThemeMode) {
  return mode === "auto"
    ? window.matchMedia("(prefers-color-scheme: dark)").matches
    : mode === "dark"
}

/** Applies a theme choice, remembers it, and reveals it as a circle growing from `origin` when supported. */
function applyTheme(mode: ThemeMode, origin: { x: number; y: number }) {
  const root = document.documentElement
  const next = resolveDark(mode)
  const flip = () => {
    root.classList.toggle("dark", next)
    try {
      localStorage.setItem(STORAGE_KEY, mode)
    } catch {
      /* storage can be blocked; the choice just won't persist */
    }
    window.dispatchEvent(new Event(EVENT))
  }

  if (
    !document.startViewTransition ||
    window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
    next === isDark()
  ) {
    flip()
    return
  }

  const { x, y } = origin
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

function originOf(event: MouseEvent<HTMLElement>) {
  const rect = event.currentTarget.getBoundingClientRect()
  return {
    x: event.clientX || rect.left + rect.width / 2,
    y: event.clientY || rect.top + rect.height / 2,
  }
}

/**
 * Light/dark switch for the public site. Auto by default; an explicit choice is remembered.
 * The change is revealed as a circle growing from the click point (View Transitions API),
 * and falls back to an instant swap where that is unsupported or motion is reduced.
 */
function ThemeToggle({ className }: { className?: string }) {
  const dark = useSyncExternalStore(subscribe, isDark, () => false)

  function toggle(event: MouseEvent<HTMLButtonElement>) {
    applyTheme(isDark() ? "light" : "dark", originOf(event))
  }

  return (
    <button
      aria-label={dark ? "Switch to light mode" : "Switch to dark mode"}
      aria-pressed={dark}
      className={cn(
        "relative flex size-11 items-center justify-center rounded-full text-foreground outline-none transition-colors hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50",
        className
      )}
      onClick={toggle}
      type="button"
    >
      <SunIcon
        aria-hidden="true"
        className={cn(
          "absolute size-5 transition-[opacity,transform] duration-300 ease-out motion-reduce:transition-none",
          dark ? "scale-50 -rotate-90 opacity-0" : "scale-100 rotate-0 opacity-100"
        )}
      />
      <MoonIcon
        aria-hidden="true"
        className={cn(
          "absolute size-5 transition-[opacity,transform] duration-300 ease-out motion-reduce:transition-none",
          dark ? "scale-100 rotate-0 opacity-100" : "scale-50 rotate-90 opacity-0"
        )}
      />
    </button>
  )
}

const MODES = [
  { mode: "light", label: "Light", Icon: SunIcon },
  { mode: "dark", label: "Dark", Icon: MoonIcon },
  { mode: "auto", label: "Auto", Icon: MonitorIcon },
] as const

/**
 * Subscribes to the active theme mode (`"light"`, `"dark"`, or `"auto"`) from
 * `localStorage` via `useSyncExternalStore`, staying in sync across theme
 * change events. Falls back to `"auto"` during SSR and initial hydration.
 *
 * @returns The currently active {@link ThemeMode}.
 */
function useThemeMode(): ThemeMode {
  return useSyncExternalStore(subscribe, readMode, () => "auto")
}

/**
 * While the stored mode is Auto, follows the device colour scheme. Mount once in an always-present
 * component (the header), not in the menu sheet, so it keeps working when the sheet is closed.
 */
function useAutoThemeSync() {
  const mode = useThemeMode()

  useEffect(() => {
    if (mode !== "auto" || readMode() !== "auto") return
    const query = window.matchMedia("(prefers-color-scheme: dark)")
    const sync = () => {
      if (readMode() !== "auto") return
      const next = query.matches
      if (isDark() === next) return
      document.documentElement.classList.toggle("dark", next)
      window.dispatchEvent(new Event(EVENT))
    }
    sync()
    query.addEventListener("change", sync)
    return () => query.removeEventListener("change", sync)
  }, [mode])
}

/** Light / Dark / Auto segmented control. Auto follows the device and updates while the page is open. */
function ThemeSwitch({ className, labelledBy }: { className?: string; labelledBy?: string }) {
  const mode = useThemeMode()

  return (
    <div
      aria-labelledby={labelledBy}
      className={cn("grid grid-cols-3 gap-1 rounded-2xl border border-border bg-muted p-1", className)}
      role="group"
    >
      {MODES.map(({ mode: value, label, Icon }) => (
        <button
          aria-pressed={mode === value}
          className={cn(
            "flex min-h-11 items-center justify-center gap-2 rounded-xl text-[15px] font-semibold text-muted-foreground outline-none transition-colors focus-visible:ring-3 focus-visible:ring-ring/50",
            mode === value ? "bg-card text-foreground shadow-sm" : "hover:text-foreground"
          )}
          key={value}
          onClick={(event) => applyTheme(value, originOf(event))}
          type="button"
        >
          <Icon aria-hidden="true" className="size-4" />
          {label}
        </button>
      ))}
    </div>
  )
}

export { ThemeToggle, ThemeSwitch, useAutoThemeSync }
