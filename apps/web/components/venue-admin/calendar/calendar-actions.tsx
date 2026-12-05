import { BanIcon, LinkIcon, PlusIcon } from "lucide-react"

import { Button } from "@workspace/ui/components/button"

import { ComingSoon } from "@/components/venue-admin/ui"

const ACTION = "h-9 gap-2 rounded-lg px-3.5 text-[13px] font-medium"

/** Share has no backend yet; Add booking opens the manual booking dialog, Block court the closure dialog. */
function CalendarActions({
  onBlockCourt,
  onAddBooking,
  canAddBooking,
}: {
  onAddBooking: () => void
  canAddBooking: boolean
  onBlockCourt: () => void
}): React.JSX.Element {
  return (
    <>
      <ComingSoon>
        <Button
          aria-disabled="true"
          className={ACTION}
          disabled
          type="button"
          variant="outline"
        >
          <LinkIcon aria-hidden="true" className="size-4" />
          Share
        </Button>
      </ComingSoon>
      <Button
        className={ACTION}
        disabled={!canAddBooking}
        onClick={onAddBooking}
        type="button"
      >
        <PlusIcon aria-hidden="true" className="size-4" />
        Add booking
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
