import { PillLink } from "@/components/site/shell/pill-link"
import { SAMPLE_CONTENT } from "@/lib/site/sample-content"

const LEVEL_STYLES: Record<string, string> = {
  Beginner: "bg-success-soft text-success-soft-foreground",
  Intermediate: "bg-blue-soft text-blue-soft-foreground",
  Advanced: "bg-coral-soft text-coral-soft-foreground",
  "All levels": "bg-muted text-muted-foreground",
}

function OpenPlayTonight() {
  return (
    <section className="px-3 pt-10 md:mx-auto md:max-w-[1280px] md:px-8 md:pt-16 md:pb-8">
      <div className="bg-coral-soft flex flex-col gap-3.5 rounded-[28px] px-4 py-6 md:gap-8 md:rounded-[36px] md:p-14">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="flex flex-col gap-2.5">
            <span className="text-coral-soft-foreground text-xs font-bold md:text-muted-foreground md:text-sm">SHORT A FOURTH?</span>
            <h2 className="font-heading text-[30px] leading-[1.05] font-extrabold tracking-[-1px] md:text-5xl md:leading-none md:tracking-[-1.5px]">
              <span className="md:hidden">Open Play tonight</span>
              <span className="hidden md:inline">Open Play happening tonight</span>
            </h2>
          </div>
          <PillLink className="hidden md:inline-flex" href="/open-play" tone="outline">
            See all sessions
          </PillLink>
        </div>
        <div className="flex flex-col gap-3.5 md:grid md:grid-cols-[repeat(auto-fit,minmax(260px,1fr))] md:gap-4">
          {SAMPLE_CONTENT.sessions.map((s, i) => (
            <div
              className={`bg-card flex flex-col gap-2.5 rounded-[18px] p-3.5 md:border-border md:gap-3.5 md:rounded-3xl md:border md:p-[22px] ${i >= 3 ? "max-md:hidden" : ""}`}
              key={`${s.time}-${s.venue}`}
            >
              <div className="flex items-center justify-between">
                <span className="font-heading text-[22px] font-extrabold md:text-[28px]">{s.time}</span>
                <span className={`rounded-full px-3 py-1.5 text-xs font-bold ${LEVEL_STYLES[s.level] ?? LEVEL_STYLES["All levels"]}`}>{s.level}</span>
              </div>
              <div className="flex flex-col gap-0.5">
                <span className="text-muted-foreground text-sm md:text-foreground md:text-base md:font-bold">
                  {s.venue}
                  <span className="md:hidden"> · {s.area}</span>
                </span>
                <span className="text-muted-foreground hidden text-sm md:block">{s.area}</span>
              </div>
              <div className="bg-border h-1.5 overflow-hidden rounded-full md:h-2">
                <div className="bg-primary md:bg-ink-band h-full rounded-full" style={{ width: s.fill }} />
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[13px] font-bold md:text-sm md:font-semibold">{s.spots}</span>
                <PillLink href="/open-play" tone="coral">
                  Join
                </PillLink>
              </div>
            </div>
          ))}
        </div>
        <PillLink className="md:hidden" href="/open-play" tone="outline">
          See all sessions
        </PillLink>
      </div>
    </section>
  )
}

export { OpenPlayTonight }
