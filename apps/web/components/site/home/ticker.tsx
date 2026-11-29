const ROW_A = ["Courts", "Open Play", "Clubs", "Coaches"]
const ROW_B = ["Book", "Join", "Play", "Repeat"]

function Row({ words, reverse, offset }: { words: string[]; reverse?: boolean; offset: number }) {
  const all = [...words, ...words, ...words, ...words]
  return (
    <div className="flex overflow-hidden">
      <div
        className={`${reverse ? "rh-slide-rev" : "rh-slide"} flex w-max gap-[.5em] pr-[.5em] font-heading text-[clamp(56px,10vw,128px)] leading-[1.05] font-semibold tracking-[-0.02em] whitespace-nowrap`}
      >
        {all.map((w, i) => (
          <span
            className={(i + offset) % 2 ? "text-transparent [-webkit-text-stroke:2px_var(--primary)]" : "text-foreground"}
            key={`${w}-${i}`}
          >
            {w}
          </span>
        ))}
      </div>
    </div>
  )
}

function Ticker() {
  return (
    <div aria-hidden="true" className="mt-14 grid gap-1 overflow-hidden">
      <Row offset={1} words={ROW_A} />
      <Row offset={0} reverse words={ROW_B} />
    </div>
  )
}

export { Ticker }
