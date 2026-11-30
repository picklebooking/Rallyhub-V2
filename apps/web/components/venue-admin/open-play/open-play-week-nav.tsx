import Link from "next/link"
import { Calendar, ChevronLeft, ChevronRight } from "lucide-react"

import { Button } from "@workspace/ui/components/button"

type OpenPlayWeekNavProps = {
  heading: string
  previousHref: string
  nextHref: string
}

const ICON_BUTTON = "size-9 rounded-lg"

function OpenPlayWeekNav({
  heading,
  previousHref,
  nextHref,
}: OpenPlayWeekNavProps): React.JSX.Element {
  return (
    <nav aria-label="Change week" className="flex items-center gap-2">
      <Button
        asChild
        className={ICON_BUTTON}
        size="icon"
        variant="outline"
      >
        <Link aria-label="Previous week" href={previousHref}>
          <ChevronLeft className="size-[18px]" />
        </Link>
      </Button>
      <div className="flex h-9 items-center gap-2 rounded-lg border border-border bg-card px-3.5 text-[13px] font-medium">
        <Calendar aria-hidden="true" className="size-4" />
        {heading}
      </div>
      <Button
        asChild
        className={ICON_BUTTON}
        size="icon"
        variant="outline"
      >
        <Link aria-label="Next week" href={nextHref}>
          <ChevronRight className="size-[18px]" />
        </Link>
      </Button>
    </nav>
  )
}

export { OpenPlayWeekNav }
