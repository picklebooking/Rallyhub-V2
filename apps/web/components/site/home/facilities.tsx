import { PillLink } from "@/components/site/shell/pill-link"
import { SAMPLE_CONTENT } from "@/lib/site/sample-content"

const CELL: Record<string, string> = {
  b: "bg-hero",
  o: "bg-ball border border-ball-foreground/30",
  f: "bg-line-soft",
}

const LEGEND = [
  { key: "b", label: "Booking" },
  { key: "o", label: "Open Play" },
  { key: "f", label: "Free" },
]

function Facilities() {
  const o = SAMPLE_CONTENT.owner
  return (
    <section className="px-3 pt-12 md:mx-auto md:max-w-[1280px] md:px-8 md:pt-24 md:pb-8">
      <div className="bg-hero text-hero-foreground flex flex-col gap-3.5 rounded-[28px] px-5 py-7 md:flex-row md:flex-wrap md:items-center md:gap-12 md:rounded-[36px] md:p-16">
        <div className="flex min-w-0 flex-col gap-3.5 md:flex-[1_1_420px] md:gap-5">
          <span className="bg-hero-foreground/15 self-start rounded-full px-3 py-[7px] text-[13px] font-semibold md:px-3.5 md:py-2 md:text-sm">
            For venue owners
          </span>
          <h2 className="font-heading text-[32px] leading-[1.05] font-extrabold tracking-[-1px] md:text-[52px] md:leading-none md:tracking-[-1.5px]">
            Run a venue? Let players find you.
          </h2>
          <p className="text-hero-muted text-[15px] leading-[1.55] md:hidden">{o.phoneBody}</p>
          <ul className="hidden flex-col gap-5 md:flex">
            {o.bullets.map((b) => (
              <li className="flex items-start gap-3 text-base leading-normal" key={b.b}>
                <span className="bg-coral text-coral-foreground flex size-[26px] flex-none items-center justify-center rounded-full">
                  <svg aria-hidden="true" fill="none" height="14" stroke="currentColor" strokeLinecap="round" strokeWidth="3" viewBox="0 0 24 24" width="14">
                    <path d="M5 12l5 5 9-10" />
                  </svg>
                </span>
                <span className="text-hero-muted">
                  <strong className="text-hero-foreground">{b.b}</strong> {b.r}
                </span>
              </li>
            ))}
          </ul>
          <div className="flex flex-col gap-3.5 md:mt-2 md:flex-row md:flex-wrap md:gap-2.5">
            <PillLink className="max-md:min-h-[52px]" href="/sign-up?role=venue" tone="coral">
              List your venue
            </PillLink>
            <PillLink className="border-hero-foreground max-md:min-h-[52px]" href="/sign-up?role=venue" tone="ghost-on-hero">
              Talk to us
            </PillLink>
          </div>
        </div>
        <div
          aria-hidden="true"
          className="bg-card text-card-foreground hidden min-w-0 flex-[1_1_420px] flex-col gap-3 rounded-3xl p-5 shadow-2xl md:flex"
        >
          <div className="flex items-center justify-between">
            <span className="font-heading text-lg font-extrabold">{o.dashTitle}</span>
            <span className="bg-success-soft text-success-soft-foreground rounded-full px-2.5 py-1.5 text-xs font-bold">Live</span>
          </div>
          <div className="text-muted-foreground grid grid-cols-[64px_repeat(5,minmax(0,1fr))] gap-1.5 text-[11px] font-bold">
            <span />
            {o.dashHours.map((h) => (
              <span key={h}>{h}</span>
            ))}
          </div>
          {o.dash.map((d) => (
            <div className="grid grid-cols-[64px_repeat(5,minmax(0,1fr))] items-center gap-1.5" key={d.court}>
              <span className="text-xs font-bold">{d.court}</span>
              {d.cells.split("").map((c, i) => (
                <span className={`h-[26px] rounded-md ${CELL[c]}`} key={i} />
              ))}
            </div>
          ))}
          <div className="text-muted-foreground flex flex-wrap gap-3.5 pt-1 text-xs">
            {LEGEND.map((l) => (
              <span className="flex items-center gap-1.5" key={l.key}>
                <span className={`size-2.5 rounded-[3px] ${CELL[l.key]}`} />
                {l.label}
              </span>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}

export { Facilities }
