import { BanIcon, LinkIcon, PlusIcon } from "lucide-react"

import { Button } from "@workspace/ui/components/button"

import { ComingSoonBadge } from "@/components/venue-admin/ui"

const ACTION = "h-9 gap-2 rounded-lg px-3.5 text-[13px] font-medium"

/** Share and Add booking have no backend yet; Block court opens the closure dialog. */
function CalendarActions({
  onBlockCourt,
}: {
  onBlockCourt: () => void
}): React.JSX.Element {
  return (
    <>
      <Button
        aria-disabled="true"
        className={ACTION}
        disabled
        type="button"
        variant="outline"
      >
        <LinkIcon aria-hidden="true" className="size-4" />
        Share
        <ComingSoonBadge />
      </Button>
      <Button aria-disabled="true" className={ACTION} disabled type="button">
        <PlusIcon aria-hidden="true" className="size-4" />
        Add booking
        <ComingSoonBadge />
      </Button>
      <Button
        className={`${ACTION} border-bad/40 text-bad hover:text-bad`}
        onClick={onBlockCourt}
        type="button"
        variant="outline"
      >
        <BanIcon aria-hidden="true" className="size-4" />
        Block court
      </Button>
    </>
  )
}

export { CalendarActions }
