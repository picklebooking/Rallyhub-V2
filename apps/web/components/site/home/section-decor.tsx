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

const STROKE = "[--sw:clamp(6px,1vw,12px)]"
const STROKE_THIN = "[--sw:clamp(4px,.6vw,8px)]"
const BALL = "text-ball [--hole:var(--ball-deep)]"

/*
 * Every shape is drawn complete. Anything that leaves its section is a whole
 * circle centered on the section edge (so the edge cuts it cleanly), and
 * anything that would otherwise end abruptly fades out with a mask.
 */

/** One placement list per zone. Phone shows the base shapes; `hidden lg:block` accents are desktop only. */
const DECOR: Record<Zone, readonly DecorShape[]> = {
  hero: [
    {
      kind: "rings",
      className: `${STROKE} text-hero-deep top-0 right-0 w-[clamp(340px,72vw,1000px)] translate-x-[40%] -translate-y-[44%]`,
    },
    {
      kind: "court",
      className: `${STROKE_THIN} text-hero-deep bottom-[2%] left-[-3%] w-[clamp(300px,46vw,680px)] -rotate-3 opacity-90`,
    },
    {
      kind: "ball",
      className: `${BALL} right-[5%] bottom-[clamp(6px,1.4vw,18px)] hidden w-[clamp(30px,3.6vw,52px)] motion-safe:animate-ball-float lg:block`,
    },
  ],
  games: [
    {
      kind: "paddle",
      className: `${STROKE_THIN} text-muted-deep right-[4%] bottom-[2%] hidden w-[clamp(90px,10vw,150px)] -rotate-[20deg] lg:block`,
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
      className: `${STROKE_THIN} text-bg-line top-[4%] right-[2%] w-[clamp(300px,44vw,640px)] rotate-[6deg]`,
    },
    {
      kind: "dots",
      className: `text-bg-line top-[56%] left-[2%] hidden w-[clamp(120px,12vw,180px)] lg:block`,
    },
  ],
  venues: [
    // Centered on the left edge: the section cuts these into clean half-rings.
    {
      kind: "arcs",
      className: `${STROKE_THIN} text-bg-line top-[22%] left-0 hidden w-[clamp(300px,34vw,520px)] -translate-x-1/2 lg:block`,
    },
  ],
  cities: [
    {
      kind: "net",
      className: `[--sw:clamp(1.5px,.2vw,2.5px)] text-bg-line top-[6%] right-[2%] w-[clamp(220px,32vw,440px)] -rotate-[5deg]`,
    },
  ],
  how: [
    {
      kind: "stripes",
      className: `[--sw:clamp(4px,.5vw,7px)] text-bg-line right-[2%] bottom-[6%] w-[clamp(160px,22vw,300px)]`,
    },
  ],
  facilities: [
    // Centered on the bottom-right corner: clean quarter-rings inside the panel.
    {
      kind: "arcs",
      className: `${STROKE} text-ink-band-tint right-0 bottom-0 w-[clamp(300px,52vw,680px)] translate-x-1/2 translate-y-1/2`,
    },
    {
      kind: "ball",
      className: `${BALL} top-[clamp(14px,2.2%,28px)] right-[clamp(14px,2.2%,28px)] hidden w-[30px] lg:block`,
    },
  ],
  finalCta: [
    {
      kind: "paddle",
      className: `${STROKE_THIN} text-hero-deep right-[4%] bottom-4 w-[clamp(70px,9vw,130px)] -rotate-[24deg] lg:top-1/2 lg:bottom-auto lg:right-[2%] lg:-translate-y-1/2`,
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

const LINE = { strokeWidth: "var(--sw, 6px)" } as const

/** Point on a circle, rounded so the SVG output stays compact and stable. */
function polar(radius: number, degrees: number): [number, number] {
  const rad = (degrees * Math.PI) / 180
  return [
    Math.round(radius * Math.cos(rad) * 100) / 100,
    Math.round(radius * Math.sin(rad) * 100) / 100,
  ]
}

/** True when (x, y) lies inside a rounded rectangle. */
function insideRoundRect(
  x: number,
  y: number,
  box: { x: number; y: number; w: number; h: number; r: number }
): boolean {
  const cx = Math.min(Math.max(x, box.x + box.r), box.x + box.w - box.r)
  const cy = Math.min(Math.max(y, box.y + box.r), box.y + box.h - box.r)
  return (
    x >= box.x &&
    x <= box.x + box.w &&
    y >= box.y &&
    y <= box.y + box.h &&
    (x - cx) ** 2 + (y - cy) ** 2 <= box.r ** 2
  )
}

function Shape({ kind, className, uid }: DecorShape & { uid: string }) {
  const base = cn("absolute block h-auto overflow-visible", className)

  if (kind === "rings") {
    // Target rings fading outward, with a solid bullseye.
    return (
      <svg
        className={cn(base, "aspect-square")}
        focusable="false"
        viewBox="-100 -100 200 200"
      >
        <g fill="none" stroke="currentColor" style={LINE}>
          <circle
            r="97"
            strokeOpacity=".45"
            vectorEffect="non-scaling-stroke"
          />
          <circle r="73" strokeOpacity=".7" vectorEffect="non-scaling-stroke" />
          <circle r="49" vectorEffect="non-scaling-stroke" />
        </g>
        <circle fill="currentColor" r="25" />
      </svg>
    )
  }

  if (kind === "arcs") {
    // Four concentric rings that fade outward. Meant to be centered on a
    // section edge or corner so the section clips them into clean arcs.
    return (
      <svg
        className={cn(base, "aspect-square")}
        focusable="false"
        viewBox="-100 -100 200 200"
      >
        <g fill="none" stroke="currentColor" style={LINE}>
          <circle
            r="96"
            strokeOpacity=".35"
            vectorEffect="non-scaling-stroke"
          />
          <circle
            r="72"
            strokeOpacity=".55"
            vectorEffect="non-scaling-stroke"
          />
          <circle r="48" strokeOpacity=".8" vectorEffect="non-scaling-stroke" />
          <circle r="24" vectorEffect="non-scaling-stroke" />
        </g>
      </svg>
    )
  }

  if (kind === "court") {
    // A regulation pickleball court from above, 10 units per foot (44 x 20 ft).
    // Kitchen (non-volley) lines sit 7 ft either side of the net, and the
    // center lines run from each kitchen line back to the baseline.
    return (
      <svg
        className={cn(base, "aspect-[460/224]")}
        focusable="false"
        viewBox="0 0 460 224"
      >
        <g
          fill="none"
          stroke="currentColor"
          strokeLinecap="round"
          strokeLinejoin="round"
          style={LINE}
        >
          <rect
            fill="currentColor"
            fillOpacity=".06"
            height="200"
            rx="2"
            stroke="none"
            width="140"
            x="160"
            y="12"
          />
          <rect
            height="200"
            vectorEffect="non-scaling-stroke"
            width="440"
            x="10"
            y="12"
          />
          <path
            d="M160 12v200M300 12v200M10 112h150M300 112h150"
            vectorEffect="non-scaling-stroke"
          />
          {/* Net, running a little past each sideline to its posts. */}
          <path
            d="M230 2v220"
            strokeDasharray="1 11"
            vectorEffect="non-scaling-stroke"
          />
        </g>
        <circle cx="230" cy="3" fill="currentColor" r="4.5" />
        <circle cx="230" cy="221" fill="currentColor" r="4.5" />
      </svg>
    )
  }

  if (kind === "paddle") {
    // Line-art paddle: edge guard, perforated face, throat and a wrapped grip.
    const face = { x: 8, y: 6, w: 84, h: 128, r: 40 }
    const holes: [number, number][] = []
    for (let row = 0; row < 8; row += 1) {
      const y = 30 + row * 14
      for (let col = 0; col < 5; col += 1) {
        const x = 26 + col * 12 + (row % 2) * 6
        if (
          insideRoundRect(x, y, { ...face, x: 22, y: 20, w: 56, h: 100, r: 28 })
        ) {
          holes.push([x, y])
        }
      }
    }
    return (
      <svg
        className={cn(base, "aspect-[100/210]")}
        focusable="false"
        viewBox="0 0 100 210"
      >
        <g
          fill="none"
          stroke="currentColor"
          strokeLinecap="round"
          strokeLinejoin="round"
          style={LINE}
        >
          <rect
            height={face.h}
            rx={face.r}
            vectorEffect="non-scaling-stroke"
            width={face.w}
            x={face.x}
            y={face.y}
          />
          <rect
            height="114"
            rx="33"
            strokeOpacity=".55"
            vectorEffect="non-scaling-stroke"
            width="70"
            x="15"
            y="13"
          />
          <path
            d="M32 134 40 154H60L68 134"
            vectorEffect="non-scaling-stroke"
          />
          <rect
            height="52"
            rx="6"
            vectorEffect="non-scaling-stroke"
            width="20"
            x="40"
            y="154"
          />
          <path
            d="M40 168l20-8M40 178l20-8M40 188l20-8"
            strokeOpacity=".7"
            vectorEffect="non-scaling-stroke"
          />
        </g>
        <g fill="currentColor">
          {holes.map(([x, y]) => (
            <circle cx={x} cy={y} key={`${x}-${y}`} r="2.6" />
          ))}
        </g>
      </svg>
    )
  }

  if (kind === "dots") {
    return (
      <svg
        className={cn(
          base,
          "aspect-[5/3] [mask-image:radial-gradient(closest-side,black_45%,transparent)]"
        )}
        focusable="false"
        viewBox="0 0 200 120"
      >
        <g fill="currentColor">
          {Array.from({ length: 5 }, (_, row) =>
            Array.from({ length: 8 }, (_, col) => (
              <circle
                cx={12 + col * 25 + (row % 2) * 6}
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

  if (kind === "net") {
    // Posts, a tape band across the top, square mesh and a bottom cord.
    const verticals = Array.from(
      { length: 19 },
      (_, i) => `M${14 + i * 12} 16v108`
    )
    const horizontals = Array.from(
      { length: 9 },
      (_, i) => `M14 ${16 + i * 12}h216`
    )
    return (
      <svg
        className={cn(base, "aspect-[244/140]")}
        focusable="false"
        viewBox="0 0 244 140"
      >
        <path
          d={[...verticals, ...horizontals].join("")}
          fill="none"
          stroke="currentColor"
          strokeLinecap="round"
          style={LINE}
          vectorEffect="non-scaling-stroke"
        />
        <g fill="currentColor">
          <rect height="12" rx="6" width="232" x="6" y="6" />
          <rect height="134" rx="3" width="6" x="2" y="4" />
          <rect height="134" rx="3" width="6" x="236" y="4" />
          <rect height="5" rx="2.5" width="232" x="6" y="122" />
        </g>
      </svg>
    )
  }

  if (kind === "stripes") {
    // A hatch patch: equal-length lines with round ends, fading at the edges.
    const lines = Array.from({ length: 8 }, (_, i) => {
      const startX = 16 + i * 22
      return `M${startX} 184l96-96`
    })
    return (
      <svg
        className={cn(
          base,
          "aspect-square [mask-image:linear-gradient(135deg,transparent,black_30%,black_70%,transparent)]"
        )}
        focusable="false"
        viewBox="0 0 200 200"
      >
        <path
          d={lines.join("")}
          fill="none"
          stroke="currentColor"
          strokeLinecap="round"
          style={LINE}
          vectorEffect="non-scaling-stroke"
        />
      </svg>
    )
  }

  // Pickleball: shaded body, a highlight, and the hole pattern in rings.
  const gradId = `ball-${uid}`
  const inner = Array.from({ length: 6 }, (_, i) => polar(19, i * 60 + 30))
  const outer = Array.from({ length: 12 }, (_, i) => polar(36, i * 30 + 15))
  return (
    <svg
      className={cn(base, "aspect-square")}
      focusable="false"
      viewBox="-50 -50 100 100"
    >
      <defs>
        <radialGradient cx="34%" cy="28%" id={gradId} r="80%">
          <stop
            offset="0"
            style={{ stopColor: "var(--hero-foreground)" }}
            stopOpacity=".5"
          />
          <stop
            offset=".45"
            style={{ stopColor: "var(--hero-foreground)" }}
            stopOpacity="0"
          />
          <stop
            offset="1"
            style={{ stopColor: "var(--ball-deep)" }}
            stopOpacity=".55"
          />
        </radialGradient>
      </defs>
      <circle fill="currentColor" r="50" />
      <circle fill={`url(#${gradId})`} r="50" />
      <g style={{ fill: "var(--hole)" }}>
        <circle r="5.5" />
        {inner.map(([x, y]) => (
          <circle cx={x} cy={y} key={`i${x}${y}`} r="4.6" />
        ))}
        {outer.map(([x, y]) => (
          <circle cx={x} cy={y} key={`o${x}${y}`} r="4" />
        ))}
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
          index % 2 === 0 ? (
            <Shape key={index} uid={`${zone}-${index}`} {...shape} />
          ) : null
        )}
      </ParallaxLayer>
      <ParallaxLayer direction="up" distance={56}>
        {DECOR[zone].map((shape, index) =>
          index % 2 === 1 ? (
            <Shape key={index} uid={`${zone}-${index}`} {...shape} />
          ) : null
        )}
      </ParallaxLayer>
    </div>
  )
}

export { SectionDecor }
