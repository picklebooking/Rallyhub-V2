import { StarIcon } from "lucide-react"
import { cn } from "@workspace/ui/lib/utils"

/** Five stars filled to `value`, including part of a star. Decorative: pair it with the number. */
function Stars({ value, className }: { value: number; className?: string }) {
  const row = (fill: string) =>
    [1, 2, 3, 4, 5].map((n) => (
      <StarIcon className={cn("size-[1em] shrink-0", fill)} key={n} />
    ))
  return (
    <span aria-hidden="true" className={cn("relative inline-flex", className)}>
      {row("text-muted-foreground/40")}
      <span
        className="absolute inset-y-0 left-0 flex overflow-hidden"
        style={{ width: `${(value / 5) * 100}%` }}
      >
        {row("fill-ball text-ball-deep")}
      </span>
    </span>
  )
}

export { Stars }
