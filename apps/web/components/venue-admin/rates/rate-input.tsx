import { Input } from "@workspace/ui/components/input"
import { cn } from "@workspace/ui/lib/utils"

type RateInputProps = Omit<React.ComponentProps<"input">, "value"> & {
  error?: string
  value?: string
}

/** Right-aligned peso amount (design `.in.tnum`), with an optional inline error. */
function RateInput({
  error,
  className,
  ...props
}: RateInputProps): React.JSX.Element {
  return (
    <div className="ml-auto w-[150px]">
      <div className="relative">
        <span
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-sm text-muted-foreground"
        >
          ₱
        </span>
        <Input
          aria-invalid={error ? true : undefined}
          className={cn(
            "h-[38px] rounded-lg border-border bg-card pr-3 pl-7 text-right text-sm tabular-nums",
            className
          )}
          inputMode="decimal"
          {...props}
        />
      </div>
      {error ? (
        <p className="mt-1 text-right text-xs text-bad" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  )
}

export { RateInput }
