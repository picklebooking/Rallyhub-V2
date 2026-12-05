import { cn } from "@workspace/ui/lib/utils"

type Zone = "hero" | "games" | "book"
type ShapeKind = "rings" | "court" | "ball"

type DecorShape = { kind: ShapeKind; className: string }

const STROKE = "[--sw:clamp(8px,1.2vw,14px)]"
const STROKE_THIN = "[--sw:clamp(5px,.8vw,9px)]"
const BALL = "text-ball [--hole:var(--ball-deep)]"

/** One placement list per zone. Phone shows the base shapes; `hidden lg:block` accents are desktop only. */
const DECOR: Record<Zone, readonly DecorShape[]> = {
  hero: [
    {
      kind: "rings",
      className: `${STROKE} text-hero-deep top-0 right-0 w-[clamp(340px,72vw,1000px)] translate-x-[40%] -translate-y-[44%]`,
    },
    {
      kind: "court",
      className: `${STROKE_THIN} text-hero-deep bottom-0 left-0 w-[clamp(320px,52vw,760px)] -translate-x-[34%] translate-y-[46%] -rotate-6`,
    },
    {
      kind: "ball",
      className: `${BALL} right-[5%] bottom-[clamp(6px,1.4vw,18px)] hidden w-[clamp(30px,3.6vw,52px)] motion-safe:animate-ball-float lg:block`,
    },
  ],
  games: [
    {
      kind: "rings",
      className: `${STROKE} text-muted-deep bottom-0 left-0 w-[clamp(300px,56vw,760px)] -translate-x-[46%] translate-y-[46%]`,
    },
    {
      kind: "ball",
      className: `${BALL} top-8 right-[3%] hidden w-[34px] lg:block`,
    },
  ],
  book: [
    {
      kind: "court",
      className: `${STROKE_THIN} text-bg-line top-0 right-0 w-[clamp(340px,54vw,820px)] translate-x-[38%] -translate-y-[42%] rotate-[8deg]`,
    },
    {
      kind: "rings",
      className: `${STROKE_THIN} text-bg-line top-[58%] left-0 hidden w-[clamp(200px,20vw,300px)] -translate-x-[58%] lg:block`,
    },
  ],
}

function Shape({ kind, className }: DecorShape) {
  const base = cn("absolute block h-auto overflow-visible", className)

  if (kind === "rings") {
    return (
      <svg
        className={cn(base, "aspect-square")}
        focusable="false"
        viewBox="-100 -100 200 200"
      >
        <g
          fill="none"
          stroke="currentColor"
          style={{ strokeWidth: "var(--sw, 8px)" }}
        >
          <circle r="97" vectorEffect="non-scaling-stroke" />
          <circle r="73" vectorEffect="non-scaling-stroke" />
          <circle r="49" vectorEffect="non-scaling-stroke" />
        </g>
        <circle fill="currentColor" r="25" />
      </svg>
    )
  }

  if (kind === "court") {
    return (
      <svg
        className={cn(base, "aspect-[2.2]")}
        focusable="false"
        viewBox="0 0 440 200"
      >
        <g
          fill="none"
          stroke="currentColor"
          strokeLinecap="square"
          style={{ strokeWidth: "var(--sw, 8px)" }}
        >
          <rect
            height="180"
            vectorEffect="non-scaling-stroke"
            width="420"
            x="10"
            y="10"
          />
          <path
            d="M220 10v180M150 10v180M290 10v180M10 100h140M290 100h140"
            vectorEffect="non-scaling-stroke"
          />
        </g>
      </svg>
    )
  }

  return (
    <svg
      className={cn(base, "aspect-square")}
      focusable="false"
      viewBox="-50 -50 100 100"
    >
      <circle fill="currentColor" r="50" />
      <g style={{ fill: "var(--hole)" }}>
        <circle r="6" />
        <circle cx="24" r="5" />
        <circle cx="12" cy="20.8" r="5" />
        <circle cx="-12" cy="20.8" r="5" />
        <circle cx="-24" r="5" />
        <circle cx="-12" cy="-20.8" r="5" />
        <circle cx="12" cy="-20.8" r="5" />
        <circle cx="40" r="4" />
        <circle cx="28.3" cy="28.3" r="4" />
        <circle cy="40" r="4" />
        <circle cx="-28.3" cy="28.3" r="4" />
        <circle cx="-40" r="4" />
        <circle cx="-28.3" cy="-28.3" r="4" />
        <circle cy="-40" r="4" />
        <circle cx="28.3" cy="-28.3" r="4" />
      </g>
    </svg>
  )
}

/**
 * Court-geometry background for a landing section. Render as the first child
 * of a `relative isolate` section; later siblings paint above it.
 */
function SectionDecor({ zone }: { zone: Zone }) {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-clip"
    >
      {DECOR[zone].map((shape, index) => (
        <Shape key={index} {...shape} />
      ))}
    </div>
  )
}

export { SectionDecor }
