import { Ban, Copy, Ellipsis, Link as LinkIcon, Users } from "lucide-react"

import { Button } from "@workspace/ui/components/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@workspace/ui/components/dropdown-menu"

type OpenPlayRowActionsProps = {
  gameLabel: string
  isPublic: boolean
  past: boolean
  started: boolean
  busy: boolean
  onCopyLink: () => void
  onSetVisibility: (isPublic: boolean) => void
  onCancel: () => void
}

function OpenPlayRowActions({
  gameLabel,
  isPublic,
  past,
  started,
  busy,
  onCopyLink,
  onSetVisibility,
  onCancel,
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
        <DropdownMenuItem disabled={past || busy} onSelect={onCopyLink}>
          <Copy />
          Copy game invite link
        </DropdownMenuItem>
        <DropdownMenuItem
          disabled={past || busy}
          onSelect={() => onSetVisibility(!isPublic)}
        >
          {isPublic ? <LinkIcon /> : <Users />}
          {isPublic ? "Make link only" : "List publicly"}
        </DropdownMenuItem>
        <DropdownMenuItem
          disabled={started || busy}
          onSelect={onCancel}
          variant="destructive"
        >
          <Ban />
          Cancel game
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

export { OpenPlayRowActions }
