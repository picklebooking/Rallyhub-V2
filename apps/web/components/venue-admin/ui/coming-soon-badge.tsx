import { Badge } from "@workspace/ui/components/badge"
import { cn } from "@workspace/ui/lib/utils"

/** Marks a designed element that has no backend yet. Never put it on something that works. */
function ComingSoonBadge({ className }: { className?: string }) {
  return (
    <Badge
      className={cn(
        "h-5 border-border bg-tray px-2 text-[11px] font-medium text-muted-foreground",
        className
      )}
      variant="outline"
    >
      Coming soon
    </Badge>
  )
}

export { ComingSoonBadge }
