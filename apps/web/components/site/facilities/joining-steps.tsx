import {
  ScrollFocus,
  ScrollStory,
  StoryBar,
} from "@/components/site/home/scroll-fx"

const STEPS = [
  ["Send a request", "Tell us about your venue and courts."],
  ["Get your invite", "Venues join by invite. Yours creates your account."],
  ["Set up and open", "Add courts, hours, rates and your payment QR."],
] as const

/** The heading stays pinned on wide screens while the steps light up in turn. */
function JoiningSteps(): React.JSX.Element {
  return (
    <section className="mx-auto max-w-[1180px] px-4 py-10 md:px-8 md:py-20">
      <ScrollStory className="grid gap-8 lg:grid-cols-[1fr_1.2fr] lg:gap-16">
        <div className="self-start lg:sticky lg:top-32">
          <h2 className="mb-5 font-heading text-[clamp(28px,3.6vw,42px)] leading-[1.15] font-semibold tracking-[-0.02em]">
            Getting your venue on.
          </h2>
          <StoryBar />
        </div>
        <ol className="flex flex-col gap-4 lg:gap-24 lg:py-10">
          {STEPS.map(([title, body], index) => (
            <li key={title}>
              <ScrollFocus className="rounded-3xl border border-border bg-card p-6 md:p-8">
                <span className="grid size-10 place-items-center rounded-full bg-primary font-semibold text-primary-foreground">
                  {index + 1}
                </span>
                <h3 className="mt-4 font-heading text-2xl font-semibold">
                  {title}
                </h3>
                <p className="mt-1 text-muted-foreground">{body}</p>
              </ScrollFocus>
            </li>
          ))}
        </ol>
      </ScrollStory>
    </section>
  )
}

export { JoiningSteps }
