"use client"

import { useEffect, useRef, useSyncExternalStore } from "react"

const SCRIPT_SRC =
  "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit"

type TurnstileApi = {
  render: (
    container: HTMLElement,
    options: {
      sitekey: string
      theme: "light" | "dark"
      size: "flexible"
      callback: (token: string) => void
      "expired-callback": () => void
      "error-callback": () => void
    }
  ) => string
  reset: (widgetId: string) => void
  remove: (widgetId: string) => void
}

declare global {
  interface Window {
    turnstile?: TurnstileApi
  }
}

function subscribeToTheme(onChange: () => void) {
  const observer = new MutationObserver(onChange)
  observer.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["class"],
  })
  return () => observer.disconnect()
}

/** The site toggles a `dark` class on <html>; follow it rather than the OS setting. */
function useSiteTheme(): "light" | "dark" {
  return useSyncExternalStore(
    subscribeToTheme,
    () =>
      document.documentElement.classList.contains("dark") ? "dark" : "light",
    () => "light"
  )
}

let scriptPromise: Promise<TurnstileApi> | null = null

function loadTurnstile(): Promise<TurnstileApi> {
  if (window.turnstile) return Promise.resolve(window.turnstile)
  scriptPromise ??= new Promise<TurnstileApi>((resolve, reject) => {
    const script = document.createElement("script")
    script.src = SCRIPT_SRC
    script.async = true
    script.onload = () =>
      window.turnstile
        ? resolve(window.turnstile)
        : reject(new Error("Turnstile failed to initialise"))
    script.onerror = () => {
      scriptPromise = null
      reject(new Error("Turnstile failed to load"))
    }
    document.head.appendChild(script)
  })
  return scriptPromise
}

type TurnstileWidgetProps = {
  siteKey: string
  /** Called with a fresh token, or null once it expires or errors. */
  onToken: (token: string | null) => void
  /** Change this value to clear the current token and re-run the check. */
  resetKey?: number
}

function TurnstileWidget({ siteKey, onToken, resetKey = 0 }: TurnstileWidgetProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const widgetIdRef = useRef<string | null>(null)
  const onTokenRef = useRef(onToken)
  const theme = useSiteTheme()

  useEffect(() => {
    onTokenRef.current = onToken
  }, [onToken])

  useEffect(() => {
    let cancelled = false
    void loadTurnstile()
      .then((turnstile) => {
        if (cancelled || !containerRef.current) return
        widgetIdRef.current = turnstile.render(containerRef.current, {
          sitekey: siteKey,
          theme,
          size: "flexible",
          callback: (token) => onTokenRef.current(token),
          "expired-callback": () => onTokenRef.current(null),
          "error-callback": () => onTokenRef.current(null),
        })
      })
      .catch(() => onTokenRef.current(null))

    return () => {
      cancelled = true
      if (widgetIdRef.current) window.turnstile?.remove(widgetIdRef.current)
      widgetIdRef.current = null
    }
  }, [siteKey, theme])

  useEffect(() => {
    if (resetKey === 0 || !widgetIdRef.current) return
    onTokenRef.current(null)
    window.turnstile?.reset(widgetIdRef.current)
  }, [resetKey])

  // Cloudflare's iframe paints a 1px light edge in dark mode. Our own border
  // sits on the wrapper and the iframe is pushed 1px outside it so the edge is
  // clipped, which keeps the box matching the inputs in both themes.
  return (
    <div className="h-[65px] w-full overflow-hidden rounded-2xl border border-input bg-background min-[860px]:rounded-[14px]">
      <div className="-mt-px -ml-px w-[calc(100%+2px)]" ref={containerRef} />
    </div>
  )
}

export { TurnstileWidget }
