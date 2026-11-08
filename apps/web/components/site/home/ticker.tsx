import { SAMPLE_CONTENT } from "@/lib/site/sample-content"

const KEYFRAMES = `
@keyframes rh-marquee { from { transform: translateX(0) } to { transform: translateX(-50%) } }
.rh-marquee { animation: rh-marquee 40s linear infinite; }
@media (prefers-reduced-motion: reduce) { .rh-marquee { animation: none; } }
`

function TickerRun({ hidden }: { hidden?: boolean }) {
  return (
    <ul aria-hidden={hidden || undefined} className="flex shrink-0 items-center gap-5 pr-5 md:gap-7 md:pr-7">
      {SAMPLE_CONTENT.ticker.map((text, i) => (
        <li className="inline-flex items-center gap-5 md:gap-7" key={`${text}-${i}`}>
          <span>{text}</span>
          <span className="border-ink bg-coral inline-block size-3 rounded-full border-2 md:size-3.5" />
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
      <div className="rh-marquee font-heading flex w-max text-lg font-bold md:text-[22px]">
        <TickerRun />
        <TickerRun hidden />
      </div>
    </div>
  )
}

export { Ticker }
