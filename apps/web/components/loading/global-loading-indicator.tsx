"use client"

import {
  useLoading,
  type LoadingKind,
} from "@/components/providers/loading-provider"
import { cn } from "@workspace/ui/lib/utils"

const loadingLabels: Record<LoadingKind, string> = {
  redirect: "Opening page",
  render: "Loading page",
}

/**
 * A pickleball bouncing on a shadow. The ball keeps its own colours (it is the
 * brand ball in both themes); the shadow follows the foreground colour so it
 * reads on light and dark.
 */
function PickleballLoader() {
  return (
    <div aria-hidden="true" className="relative h-[84px] w-16">
      <div className="rh-loader-ball absolute bottom-3 left-1/2 -ml-[22px] size-11">
        <svg className="rh-loader-spin size-full" viewBox="0 0 44 44">
          <circle
            cx="22"
            cy="22"
            r="21"
            fill="#D7F205"
            stroke="#B4CA04"
            strokeWidth="2"
          />
          <g fill="#7C8A00" opacity="0.75">
            <circle cx="22" cy="22" r="2.6" />
            <circle cx="22" cy="11" r="2.4" />
            <circle cx="22" cy="33" r="2.4" />
            <circle cx="12.5" cy="16.5" r="2.4" />
            <circle cx="31.5" cy="16.5" r="2.4" />
            <circle cx="12.5" cy="27.5" r="2.4" />
            <circle cx="31.5" cy="27.5" r="2.4" />
            <circle cx="6.5" cy="22" r="1.9" />
            <circle cx="37.5" cy="22" r="1.9" />
          </g>
          <path
            d="M9 14 A15 15 0 0 1 20 6"
            fill="none"
            stroke="#FFFFFF"
            strokeLinecap="round"
            strokeOpacity="0.45"
            strokeWidth="2.4"
          />
        </svg>
      </div>
      <div className="rh-loader-shadow absolute bottom-1 left-1/2 -ml-[22px] h-2 w-11 rounded-[50%] bg-foreground" />
    </div>
  )
}

function GlobalLoadingIndicator() {
  const loading = useLoading()
  const kind = loading.kind
  const isVisible = loading.isLoading
  const label = loading.label ?? (kind ? loadingLabels[kind] : "Loading")

  return (
    <div
      aria-live="polite"
      aria-atomic="true"
      className={cn(
        "pointer-events-none fixed inset-0 z-[100] grid place-items-center bg-background/70 backdrop-blur-sm transition-opacity duration-200",
        isVisible ? "opacity-100" : "opacity-0"
      )}
    >
      <div className="flex flex-col items-center gap-4 text-center">
        <PickleballLoader />
        <div>
          <p className="text-sm font-semibold text-foreground">{label}</p>
          <p className="mt-1 text-xs text-muted-foreground">
            Please wait a moment.
          </p>
        </div>
      </div>
    </div>
  )
}

export { GlobalLoadingIndicator, PickleballLoader }
