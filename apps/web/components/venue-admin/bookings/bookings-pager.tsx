import { ChevronLeft, ChevronRight } from "lucide-react"

import { Button } from "@workspace/ui/components/button"

import { pageItems } from "@/components/venue-admin/bookings/booking-view"
import { StatusChip } from "@/components/venue-admin/ui"

const SMALL = "h-[30px] rounded-[7px] px-2.5 text-xs font-medium"

function BookingsPager({
  page,
  pages,
  onPage,
}: {
  page: number
  pages: number
  onPage: (page: number) => void
}): React.JSX.Element {
  return (
    <>
      <Button
        aria-label="Previous page"
        className={SMALL}
        disabled={page <= 1}
        onClick={() => onPage(page - 1)}
        type="button"
        variant="outline"
      >
        <ChevronLeft className="size-[15px]" />
      </Button>
      {pageItems(page, pages).map((item, index) =>
        item === "gap" ? (
          <span key={`gap-${index}`}>…</span>
        ) : item === page ? (
          <StatusChip key={item} noDot tone="primary">
            <span aria-current="page">{item}</span>
          </StatusChip>
        ) : (
          <Button
            className={SMALL}
            key={item}
            onClick={() => onPage(item)}
            type="button"
            variant="ghost"
          >
            {item}
          </Button>
        )
      )}
      <Button
        aria-label="Next page"
        className={SMALL}
        disabled={page >= pages}
        onClick={() => onPage(page + 1)}
        type="button"
        variant="outline"
      >
        <ChevronRight className="size-[15px]" />
      </Button>
    </>
  )
}

export { BookingsPager }
