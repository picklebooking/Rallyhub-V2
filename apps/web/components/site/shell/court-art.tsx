import { cn } from "@workspace/ui/lib/utils"

type CourtArtProps = { tone: 1 | 2 | 3 | 4 | 5; variant?: "tilted" | "flat"; className?: string }

const TONE_BG: Record<CourtArtProps["tone"], string> = {
  1: "bg-court-1",
  2: "bg-court-2",
  3: "bg-court-3",
  4: "bg-court-4",
  5: "bg-court-5",
}

/** The drawn court tile from the boards: centre line, two kitchen lines, a ball. Size it with className. */
function CourtArt({ tone, variant = "tilted", className }: CourtArtProps) {
  return (
    <div aria-hidden="true" className={cn("relative flex items-center justify-center overflow-hidden", TONE_BG[tone], className)}>
      <div
        className="relative h-[76%] w-[58%] border-4 border-hero-foreground/90"
        style={variant === "tilted" ? { transform: "perspective(500px) rotateX(38deg)" } : undefined}
      >
        <div className="absolute inset-x-0 top-1/2 border-t-4 border-hero-foreground/90" />
        <div className="absolute inset-x-0 top-[34%] border-t-[3px] border-hero-foreground/70" />
        <div className="absolute inset-x-0 top-[66%] border-t-[3px] border-hero-foreground/70" />
        <div className="absolute top-0 left-1/2 h-[34%] border-l-[3px] border-hero-foreground/70" />
        <div className="absolute bottom-0 left-1/2 h-[34%] border-l-[3px] border-hero-foreground/70" />
      </div>
    </div>
  )
}

export { CourtArt }
