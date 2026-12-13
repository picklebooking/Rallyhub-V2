import Link from "next/link"
import { ArrowRightIcon } from "lucide-react"

function SoloCard() {
  return (
    <div className="flex flex-col gap-2 rounded-[20px] bg-secondary p-[18px]">
      <span className="font-heading text-lg font-semibold">Playing solo?</span>
      <span className="text-sm leading-normal text-muted-foreground">
        Join an Open Play session instead of booking a whole court.
      </span>
      <Link
        className="inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-primary outline-none focus-visible:underline"
        href="/open-play"
      >
        Browse Open Play
        <ArrowRightIcon aria-hidden="true" className="size-4" />
      </Link>
    </div>
  )
}

export { SoloCard }
