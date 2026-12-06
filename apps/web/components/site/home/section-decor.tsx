import { cn } from "@workspace/ui/lib/utils"

import { ParallaxLayer } from "./scroll-fx"

type Zone =
  | "hero"
  | "games"
  | "book"
  | "venues"
  | "cities"
  | "how"
  | "facilities"
  | "finalCta"
type ShapeKind =
  | "rings"
  | "court"
  | "ball"
  | "paddle"
  | "dots"
  | "arcs"
  | "net"
  | "stripes"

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
      kind: "paddle",
      className: `${STROKE} text-muted-deep bottom-0 left-0 w-[clamp(130px,20vw,260px)] -translate-x-[18%] translate-y-[26%] rotate-[24deg]`,
    },
    {
      kind: "dots",
      className: `text-muted-deep top-6 left-[46%] hidden w-[clamp(140px,16vw,220px)] lg:block`,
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
      kind: "dots",
      className: `text-bg-line top-[56%] left-[2%] hidden w-[clamp(120px,12vw,180px)] lg:block`,
    },
  ],
  venues: [
    {
      kind: "arcs",
      className: `${STROKE_THIN} text-bg-line top-[4%] left-0 hidden w-[clamp(200px,24vw,340px)] -translate-x-[40%] lg:block`,
    },
  ],
  cities: [
    {
      kind: "net",
      className: `[--sw:clamp(2px,.3vw,3px)] text-bg-line top-[8%] right-0 w-[clamp(220px,34vw,460px)] translate-x-[30%] -rotate-[8deg]`,
    },
  ],
  how: [
    {
      kind: "stripes",
      className: `[--sw:clamp(3px,.45vw,6px)] text-bg-line right-0 bottom-0 w-[clamp(200px,28vw,380px)] translate-x-[22%] translate-y-[24%]`,
    },
  ],
  facilities: [
    {
      kind: "arcs",
      className: `${STROKE} text-ink-band-tint right-0 bottom-0 w-[clamp(280px,48vw,620px)] translate-x-[4%] translate-y-[6%] -scale-x-100`,
    },
    {
      kind: "ball",
      className: `${BALL} top-[clamp(14px,2.2%,28px)] right-[clamp(14px,2.2%,28px)] hidden w-[30px] lg:block`,
    },
  ],
  finalCta: [
    {
      kind: "paddle",
      className: `${STROKE} text-hero-deep top-0 right-0 w-[clamp(150px,22vw,300px)] translate-x-[26%] -translate-y-[22%] -rotate-[28deg]`,
    },
    // Bottom-left, inside the panel padding: clear of both CTA buttons.
    {
      kind: "ball",
      className: `${BALL} bottom-3 left-[4%] hidden w-9 lg:block`,
    },
  ],
}

/**
 * Zones whose shapes may cross the section's bottom edge. They clip sideways
 * only and tuck behind the next (positioned) section's card.
 */
const BLEED_ZONES: ReadonlySet<Zone> = new Set(["how"])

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

  if (kind === "paddle") {
    return (
      <svg
        className={cn(base, "aspect-[1/2]")}
        focusable="false"
        viewBox="0 0 100 200"
      >
        <rect
          fill="none"
          height="116"
          rx="42"
          stroke="currentColor"
          style={{ strokeWidth: "var(--sw, 8px)" }}
          vectorEffect="non-scaling-stroke"
          width="82"
          x="9"
          y="8"
        />
        <rect
          fill="currentColor"
          height="64"
          rx="7"
          width="18"
          x="41"
          y="126"
        />
        <g fill="currentColor">
          {[34, 50, 66].flatMap((y) =>
            [32, 50, 68].map((x) => (
              <circle cx={x} cy={y} key={`${x}-${y}`} r="3.5" />
            ))
          )}
        </g>
      </svg>
    )
  }

  if (kind === "dots") {
    return (
      <svg
        className={cn(base, "aspect-[5/3]")}
        focusable="false"
        viewBox="0 0 200 120"
      >
        <g fill="currentColor">
          {Array.from({ length: 5 }, (_, row) =>
            Array.from({ length: 8 }, (_, col) => (
              <circle
                cx={12 + col * 25}
                cy={12 + row * 24}
                key={`${row}-${col}`}
                r="4.5"
              />
            ))
          )}
        </g>
      </svg>
    )
  }

  if (kind === "arcs") {
    return (
      <svg
        className={cn(base, "aspect-square")}
        focusable="false"
        viewBox="0 0 200 200"
      >
        <g
          fill="none"
          stroke="currentColor"
          style={{ strokeWidth: "var(--sw, 8px)" }}
        >
          <path
            d="M0 8A192 192 0 0 1 192 200"
            vectorEffect="non-scaling-stroke"
          />
          <path
            d="M0 60A140 140 0 0 1 140 200"
            vectorEffect="non-scaling-stroke"
          />
          <path
            d="M0 112A88 88 0 0 1 88 200"
            vectorEffect="non-scaling-stroke"
          />
        </g>
      </svg>
    )
  }

  if (kind === "net") {
    const vertical = Array.from(
      { length: 11 },
      (_, i) => `M${i * 20} 0v120`
    ).join("")
    const horizontal = Array.from(
      { length: 7 },
      (_, i) => `M0 ${i * 20}h200`
    ).join("")
    return (
      <svg
        className={cn(base, "aspect-[5/3]")}
        focusable="false"
        viewBox="0 0 200 120"
      >
        <path
          d={vertical + horizontal}
          fill="none"
          stroke="currentColor"
          style={{ strokeWidth: "var(--sw, 2px)" }}
          vectorEffect="non-scaling-stroke"
        />
        <rect fill="currentColor" height="7" width="200" />
      </svg>
    )
  }

  if (kind === "stripes") {
    return (
      <svg
        className={cn(base, "aspect-square")}
        focusable="false"
        viewBox="0 0 200 200"
      >
        <path
          d="M0 40L40 0M0 80L80 0M0 120L120 0M0 160L160 0M0 200L200 0M40 200L200 40M80 200L200 80M120 200L200 120M160 200L200 160"
          fill="none"
          stroke="currentColor"
          style={{ strokeWidth: "var(--sw, 4px)" }}
          vectorEffect="non-scaling-stroke"
        />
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
 * of a `relative isolate` section; later siblings paint above it. Panels
 * (facilities, finalCta) host it inside, with `overflow-clip` and their radius.
 */
function SectionDecor({ zone }: { zone: Zone }) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        "pointer-events-none absolute inset-0",
        BLEED_ZONES.has(zone) ? "overflow-x-clip" : "overflow-clip"
      )}
    >
      {/* Two layers drift at different speeds, which reads as depth behind the content. */}
      <ParallaxLayer direction="down" distance={36}>
        {DECOR[zone].map((shape, index) =>
          index % 2 === 0 ? <Shape key={index} {...shape} /> : null
        )}
      </ParallaxLayer>
      <ParallaxLayer direction="up" distance={56}>
        {DECOR[zone].map((shape, index) =>
          index % 2 === 1 ? <Shape key={index} {...shape} /> : null
        )}
      </ParallaxLayer>
    </div>
  )
}

export { SectionDecor }
