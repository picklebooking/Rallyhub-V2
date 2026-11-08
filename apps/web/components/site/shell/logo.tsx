import { cn } from "@workspace/ui/lib/utils"

type RallyHubLogoProps = { size?: number; withWordmark?: boolean; className?: string }

function RallyHubLogo({ size = 30, withWordmark = true, className }: RallyHubLogoProps) {
  return (
    <span className={cn("inline-flex items-center gap-2.5 font-heading font-extrabold tracking-[-0.5px]", className)}>
      <svg aria-hidden="true" height={size} viewBox="0 0 30 30" width={size}>
        <circle className="fill-ball stroke-ball-foreground" cx="15" cy="15" r="14" strokeWidth="2" />
        <circle className="fill-ball-foreground" cx="10" cy="10" r="2" />
        <circle className="fill-ball-foreground" cx="18" cy="9" r="2" />
        <circle className="fill-ball-foreground" cx="21" cy="17" r="2" />
        <circle className="fill-ball-foreground" cx="13" cy="18" r="2" />
      </svg>
      {withWordmark ? <span style={{ fontSize: size * 0.8 }}>RallyHub</span> : <span className="sr-only">RallyHub</span>}
    </span>
  )
}

export { RallyHubLogo }
