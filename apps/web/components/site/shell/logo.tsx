import Image from "next/image"
import { cn } from "@workspace/ui/lib/utils"

type RallyHubLogoProps = {
  /** Fixed mark size in px. Omit for the board sizes (26px phone, 30px desktop). */
  size?: number
  withWordmark?: boolean
  className?: string
}

function RallyHubLogo({ size, withWordmark = true, className }: RallyHubLogoProps) {
  return (
    <span className={cn("inline-flex items-center gap-2 font-heading text-[21px] font-extrabold tracking-[-0.5px] md:gap-2.5 md:text-2xl", className)}>
      <Image
        alt=""
        aria-hidden="true"
        className={size ? "shrink-0" : "size-[26px] shrink-0 md:size-[30px]"}
        height={size ?? 30}
        src="/brand/rallyhub-mark.svg"
        width={size ?? 30}
      />
      {withWordmark ? <span>RallyHub</span> : <span className="sr-only">RallyHub</span>}
    </span>
  )
}

export { RallyHubLogo }
