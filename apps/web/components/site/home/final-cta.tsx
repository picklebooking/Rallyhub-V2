import { PillLink } from "@/components/site/shell/pill-link"

function FinalCta() {
  return (
    <section className="px-3 pt-10 pb-10 md:mx-auto md:max-w-[1280px] md:px-8 md:pt-24 md:pb-16">
      <div className="bg-coral text-coral-foreground flex flex-col items-center gap-4 rounded-[28px] px-5 py-8 text-center md:gap-6 md:rounded-[36px] md:px-14 md:py-[72px]">
        <h2 className="font-heading text-[34px] leading-none font-extrabold tracking-[-1px] md:max-w-[820px] md:text-[64px] md:tracking-[-2px]">
          More rallies. Less group-chat chaos.
        </h2>
        <div className="flex w-full flex-wrap justify-center gap-2.5 md:w-auto">
          <PillLink
            className="max-md:min-h-[52px] max-md:w-full max-md:text-[15px] md:bg-coral-foreground md:text-coral md:hover:bg-coral-foreground/90"
            href="/venues"
            size="lg"
            tone="ink"
          >
            Book a court
          </PillLink>
          <PillLink className="border-coral-foreground text-coral-foreground hover:bg-coral-foreground/10 hidden border-2 bg-transparent md:inline-flex" href="/open-play" size="lg" tone="outline">
            Find Open Play
          </PillLink>
        </div>
      </div>
    </section>
  )
}

export { FinalCta }
