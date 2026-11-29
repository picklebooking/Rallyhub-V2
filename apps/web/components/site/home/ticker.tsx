import { cn } from "@workspace/ui/lib/utils"

const KEYFRAMES = `
@keyframes rh-marquee { from { transform: translateX(0) } to { transform: translateX(-50%) } }
.rh-marquee { animation: rh-marquee 40s linear infinite; }
@media (prefers-reduced-motion: reduce) { .rh-marquee { animation: none; } }
`

// Phone board (MobileLander) uses shorter strings and small borderless dots.
const TICKER_ITEMS = [
  "Live court availability",
  "Pay the venue directly",
  "Venue-confirmed bookings",
  "Open Play join links",
]

function TickerRun({
  hidden,
  items,
  phone,
}: {
  hidden?: boolean
  items: readonly string[]
  phone?: boolean
}) {
  return (
    <ul
      aria-hidden={hidden || undefined}
      className={cn(
        "flex shrink-0 items-center",
        phone ? "gap-[7px] pr-[7px]" : "gap-7 pr-7"
      )}
    >
      {items.map((text, i) => (
        <li
          className={cn(
            "inline-flex items-center",
            phone ? "gap-[7px]" : "gap-7"
          )}
          key={`${text}-${i}`}
        >
          <span>{text}</span>
          <span
            className={cn(
              "inline-block rounded-full bg-coral",
              phone ? "size-2" : "size-3.5 border-2 border-ink"
            )}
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
      className="mt-6 overflow-hidden border-y border-border py-3.5 whitespace-nowrap md:mt-10 md:py-[18px]"
      role="region"
    >
      <style>{KEYFRAMES}</style>
      <div className="rh-marquee flex w-max font-heading text-lg font-bold md:hidden">
        <TickerRun items={TICKER_ITEMS} phone />
        <TickerRun hidden items={TICKER_ITEMS} phone />
      </div>
      <div className="rh-marquee hidden w-max font-heading text-[22px] font-bold md:flex">
        <TickerRun items={TICKER_ITEMS} />
        <TickerRun hidden items={TICKER_ITEMS} />
      </div>
    </div>
  )
}

export { Ticker }
