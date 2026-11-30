import { cn } from "@workspace/ui/lib/utils"

type ProgressBarProps = {
  /** 0 to 100. */
  value: number
  tone?: "primary" | "ok" | "warn"
  label: string
  className?: string
}

/** 6px track with a rounded fill (design `.bar`). */
function ProgressBar({
  value,
  tone = "primary",
  label,
  className,
}: ProgressBarProps): React.JSX.Element {
  const clamped = Math.min(100, Math.max(0, value))
  return (
    <div
      aria-label={label}
      aria-valuemax={100}
      aria-valuemin={0}
      aria-valuenow={Math.round(clamped)}
      className={cn(
        "h-1.5 overflow-hidden rounded-full border border-border bg-tray",
        className
      )}
      role="progressbar"
    >
      <i
        className={cn(
          "block h-full rounded-full",
          tone === "primary" && "bg-primary",
          tone === "ok" && "bg-ok",
          tone === "warn" && "bg-warn-bar"
        )}
        style={{ width: `${clamped}%` }}
      />
    </div>
  )
}

export { ProgressBar }
