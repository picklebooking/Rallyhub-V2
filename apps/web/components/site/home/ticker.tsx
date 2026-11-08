import { cn } from "@workspace/ui/lib/utils"

import { SAMPLE_CONTENT } from "@/lib/site/sample-content"

const KEYFRAMES = `
@keyframes rh-marquee { from { transform: translateX(0) } to { transform: translateX(-50%) } }
.rh-marquee { animation: rh-marquee 40s linear infinite; }
@media (prefers-reduced-motion: reduce) { .rh-marquee { animation: none; } }
`

// Phone board (MobileLander) uses shorter strings and small borderless dots.
const PHONE_TICKER = ["Open Play tonight", "Live availability", "Instant confirmation", "Indoor AC"]

function TickerRun({ hidden, items, phone }: { hidden?: boolean; items: readonly string[]; phone?: boolean }) {
  return (
    <ul aria-hidden={hidden || undefined} className={cn("flex shrink-0 items-center", phone ? "gap-[7px] pr-[7px]" : "gap-7 pr-7")}>
      {items.map((text, i) => (
        <li className={cn("inline-flex items-center", phone ? "gap-[7px]" : "gap-7")} key={`${text}-${i}`}>
          <span>{text}</span>
          <span
            className={cn("bg-coral inline-block rounded-full", phone ? "size-2" : "border-ink size-3.5 border-2")}
          />
        </li>
      ))}
    </ul>
  )
}

function Ticker() {
  return (
    <div
      aria-label="Highlights"
      className="border-border mt-6 overflow-hidden border-y py-3.5 whitespace-nowrap md:mt-10 md:py-[18px]"
      role="region"
    >
      <style>{KEYFRAMES}</style>
      <div className="rh-marquee font-heading flex w-max text-lg font-bold md:hidden">
        <TickerRun items={PHONE_TICKER} phone />
        <TickerRun hidden items={PHONE_TICKER} phone />
      </div>
      <div className="rh-marquee font-heading hidden w-max text-[22px] font-bold md:flex">
        <TickerRun items={SAMPLE_CONTENT.ticker} />
        <TickerRun hidden items={SAMPLE_CONTENT.ticker} />
      </div>
    </div>
  )
}

export { Ticker }
