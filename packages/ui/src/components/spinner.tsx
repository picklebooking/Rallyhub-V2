import { LoaderCircleIcon, LoaderIcon } from "lucide-react"
import { cn } from "@workspace/ui/lib/utils"

function Spinner({
  className,
  ...props
}: Omit<React.ComponentProps<typeof LoaderIcon>, "children">) {
  return (
    <LoaderCircleIcon
      role="status"
      aria-label="Loading"
      className={cn("size-4 animate-spin", className)}
      {...props}
    />
  )
}

export { Spinner }
