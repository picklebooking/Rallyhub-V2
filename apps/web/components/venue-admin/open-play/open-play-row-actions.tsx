import { Ellipsis, Link as LinkIcon, Users } from "lucide-react"

import { Button } from "@workspace/ui/components/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@workspace/ui/components/dropdown-menu"

import { ComingSoonBadge } from "@/components/venue-admin/ui"

type OpenPlayRowActionsProps = {
  gameLabel: string
  isPublic: boolean
  past: boolean
  busy: boolean
  onSetVisibility: (isPublic: boolean) => void
}

function OpenPlayRowActions({
  gameLabel,
  isPublic,
  past,
  busy,
  onSetVisibility,
}: OpenPlayRowActionsProps): React.JSX.Element {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          aria-label={`Actions for ${gameLabel}`}
          className="size-7 rounded-lg border-0 shadow-none"
          size="icon-sm"
          type="button"
          variant="ghost"
        >
          <Ellipsis className="size-[15px]" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="site-theme font-workspace">
        <DropdownMenuItem
          disabled={past || busy}
          onSelect={() => onSetVisibility(!isPublic)}
        >
          {isPublic ? <LinkIcon /> : <Users />}
          {isPublic ? "Make link only" : "List publicly"}
        </DropdownMenuItem>
        <DropdownMenuItem aria-disabled="true" disabled>
          Cancel game
          <ComingSoonBadge />
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

export { OpenPlayRowActions }
