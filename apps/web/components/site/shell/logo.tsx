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
      <svg
        aria-hidden="true"
        className={size ? undefined : "size-[26px] md:size-[30px]"}
        height={size}
        viewBox="0 0 30 30"
        width={size}
      >
        <circle className="fill-ball stroke-ball-foreground" cx="15" cy="15" r="14" strokeWidth="2" />
        <circle className="fill-ball-foreground" cx="10" cy="10" r="2" />
        <circle className="fill-ball-foreground" cx="18" cy="9" r="2" />
        <circle className="fill-ball-foreground" cx="21" cy="17" r="2" />
        <circle className="fill-ball-foreground" cx="13" cy="18" r="2" />
        <circle className="fill-ball-foreground max-md:hidden" cx="16" cy="24" r="1.6" />
        <circle className="fill-ball-foreground max-md:hidden" cx="7" cy="17" r="1.6" />
      </svg>
      {withWordmark ? <span>RallyHub</span> : <span className="sr-only">RallyHub</span>}
    </span>
  )
}

export { RallyHubLogo }
