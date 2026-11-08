import { PillLink } from "@/components/site/shell/pill-link"
import type { VenueOpenPlaySession } from "@/lib/venues/sample-venue-details"

function spotsText(s: VenueOpenPlaySession): string {
  return `${s.spotsLeft} spot${s.spotsLeft === 1 ? "" : "s"} left`
}

function VenueOpenPlay({ sessions }: { sessions: VenueOpenPlaySession[] }) {
  if (sessions.length === 0) return null
  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-2">
        <h2 className="font-heading text-3xl font-extrabold tracking-[-0.8px]">Open Play at this venue</h2>
        <span className="text-muted-foreground text-sm">Need just one spot? Join a session.</span>
      </div>
      <ul className="grid grid-cols-[repeat(auto-fit,minmax(260px,1fr))] gap-3">
        {sessions.map((s) => (
          <li className="bg-coral-soft flex items-center gap-3.5 rounded-[22px] p-[18px]" key={`${s.day}-${s.time}-${s.court}`}>
            <span className="bg-card flex size-16 shrink-0 flex-col items-center justify-center rounded-2xl">
              <span className="text-coral-soft-foreground text-[11px] font-bold">{s.day}</span>
              <span className="font-heading text-xl font-extrabold">{s.time}</span>
            </span>
            <span className="flex min-w-0 flex-1 flex-col gap-1">
              <span className="text-[15px] font-bold">{s.level}</span>
              <span className="text-muted-foreground text-[13px]">
                {s.court} · {spotsText(s)}
              </span>
            </span>
            <PillLink aria-label={`Join ${s.level} Open Play, ${s.dayLabel} ${s.timeLong}`} className="px-4 text-sm" href="/open-play" tone="coral">
              Join
            </PillLink>
          </li>
        ))}
      </ul>
    </>
  )
}

function VenueOpenPlayPhone({ sessions }: { sessions: VenueOpenPlaySession[] }) {
  return (
    <ul className="flex flex-col gap-3 px-4 pt-4 pb-10">
      {sessions.map((s) => {
        const filled = Math.round(((s.capacity - s.spotsLeft) / s.capacity) * 100)
        return (
          <li className="border-border bg-card flex flex-col gap-2.5 rounded-[20px] border p-4" key={`${s.day}-${s.time}-${s.court}`}>
            <div className="flex items-center justify-between">
              <span className="font-heading text-[22px] font-extrabold">{s.timeLong}</span>
              <span className="bg-coral-soft text-coral-soft-foreground rounded-full px-2.5 py-1.5 text-xs font-bold">{s.level}</span>
            </div>
            <span className="text-muted-foreground text-sm">
              {s.dayLabel} · {s.court} · {s.duration}
            </span>
            <div aria-hidden="true" className="bg-border h-1.5 overflow-hidden rounded-full">
              <div className="bg-primary h-full" style={{ width: `${filled}%` }} />
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[13px] font-bold">
                {s.spotsLeft} of {s.capacity} spots left
              </span>
              <PillLink aria-label={`Join ${s.level} Open Play, ${s.dayLabel} ${s.timeLong}`} className="px-[18px] text-sm" href="/open-play" tone="coral">
                Join
              </PillLink>
            </div>
          </li>
        )
      })}
    </ul>
  )
}

export { VenueOpenPlay, VenueOpenPlayPhone }
