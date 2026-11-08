const STEPS = [
  { n: "1", title: "Find", body: "Search by area and time. Every opening you see is live from the venue." },
  { n: "2", title: "Book or join", body: "Reserve the whole court or claim a spot in Open Play." },
  { n: "3", title: "Play", body: "Instant confirmation and a reminder before you play." },
]

function HowItWorks() {
  return (
    <section
      className="flex flex-col gap-5 px-4 pt-12 md:mx-auto md:max-w-[1280px] md:items-center md:gap-10 md:px-8 md:pt-24 md:pb-8 md:text-center"
      id="how-it-works"
    >
      <h2 className="font-heading text-[30px] leading-none font-extrabold tracking-[-1px] md:text-[52px] md:tracking-[-1.5px]">Court to game in three taps</h2>
      <div className="flex flex-col gap-5 md:grid md:w-full md:grid-cols-[repeat(auto-fit,minmax(240px,1fr))] md:gap-6">
        {STEPS.map((s) => (
          <div className="flex items-start gap-3.5 md:flex-col md:items-center md:gap-3.5 md:px-4 md:py-2" key={s.n}>
            <span className="bg-ink-band text-ink-foreground font-heading flex size-12 flex-none items-center justify-center rounded-full text-xl font-extrabold md:size-[72px] md:text-[30px]">
              {s.n}
            </span>
            <span className="flex flex-col gap-1 md:items-center">
              <span className="font-heading text-xl font-extrabold md:text-2xl">{s.title}</span>
              <span className="text-muted-foreground text-sm leading-[1.55] md:max-w-[300px] md:text-[15px] md:leading-[1.6]">{s.body}</span>
            </span>
          </div>
        ))}
      </div>
    </section>
  )
}

export { HowItWorks }
