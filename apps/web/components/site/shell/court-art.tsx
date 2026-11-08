import { cn } from "@workspace/ui/lib/utils"

type CourtArtVariant = "lander" | "grid" | "venue" | "flat"
type CourtArtProps = { tone: 1 | 2 | 3 | 4 | 5; variant?: CourtArtVariant; className?: string }

const TONE_BG: Record<CourtArtProps["tone"], string> = {
  1: "bg-court-1",
  2: "bg-court-2",
  3: "bg-court-3",
  4: "bg-court-4",
  5: "bg-court-5",
}

const LINE = "border-hero-foreground/90"
const SOFT = "border-hero-foreground/70"

/**
 * Each board draws its court tile with its own proportions and line weights:
 * - lander: Main (kitchen and service lines) / MobileLander (net only)
 * - grid: Marketplace / MobileMarketplace (net and kitchen lines)
 * - venue: VenueBooking / MobileBooking (heavier lines, steeper tilt)
 * - flat: MarketplaceMap list thumbnail (untilted, net only)
 */
const VARIANTS: Record<CourtArtVariant, { box: string; net: string; kitchen?: string; kitchenAt?: [string, string]; service?: string }> = {
  lander: {
    box: "h-[72%] w-[46%] border-[3px] [transform:perspective(400px)_rotateX(36deg)] md:h-[76%] md:w-[58%] md:border-4 md:[transform:perspective(500px)_rotateX(38deg)]",
    net: "border-t-[3px] md:border-t-4",
    kitchen: "hidden border-t-[3px] md:block",
    kitchenAt: ["top-[34%]", "top-[66%]"],
    service: "hidden border-l-[3px] md:block",
  },
  grid: {
    box: "h-[74%] w-[44%] border-[3px] [transform:perspective(400px)_rotateX(36deg)] md:w-[48%] md:[transform:perspective(420px)_rotateX(36deg)]",
    net: "border-t-[3px]",
    kitchen: "border-t-2",
    kitchenAt: ["top-[33%]", "top-[67%]"],
  },
  venue: {
    box: "h-[78%] w-[44%] border-4 [transform:perspective(480px)_rotateX(42deg)] md:h-[80%] md:w-[40%] md:[transform:perspective(560px)_rotateX(42deg)]",
    net: "border-t-4",
    kitchen: "border-t-[3px]",
    kitchenAt: ["top-[33%]", "top-[67%]"],
  },
  flat: {
    box: "h-[67%] w-[43%] border-[3px]",
    net: "border-t-[3px]",
  },
}

/** The drawn court tile from the boards. Size the tile with className. */
function CourtArt({ tone, variant = "lander", className }: CourtArtProps) {
  const v = VARIANTS[variant]
  return (
    <div aria-hidden="true" className={cn("relative flex items-center justify-center overflow-hidden", TONE_BG[tone], className)}>
      <div className={cn("relative", LINE, v.box)}>
        <div className={cn("absolute inset-x-0 top-1/2", LINE, v.net)} />
        {v.kitchen && v.kitchenAt
          ? v.kitchenAt.map((top) => <div className={cn("absolute inset-x-0", top, SOFT, v.kitchen)} key={top} />)
          : null}
        {v.service ? (
          <>
            <div className={cn("absolute top-0 left-1/2 h-[34%]", SOFT, v.service)} />
            <div className={cn("absolute bottom-0 left-1/2 h-[34%]", SOFT, v.service)} />
          </>
        ) : null}
      </div>
    </div>
  )
}

export { CourtArt }
