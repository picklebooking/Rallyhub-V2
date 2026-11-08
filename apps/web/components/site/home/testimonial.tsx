import { SAMPLE_CONTENT } from "@/lib/site/sample-content"

function Testimonial() {
  const t = SAMPLE_CONTENT.testimonial
  return (
    <section className="px-4 pt-12 md:mx-auto md:max-w-[1280px] md:px-8 md:pt-24 md:pb-8">
      <figure className="flex flex-col gap-3.5 md:mx-auto md:max-w-[900px] md:items-center md:gap-6 md:text-center">
        <blockquote className="font-heading text-2xl leading-[1.3] font-bold md:text-4xl md:leading-[1.25] md:tracking-[-0.5px]">
          &ldquo;{t.quote}&rdquo;
        </blockquote>
        <figcaption className="flex items-center gap-3 text-sm md:text-[15px]">
          <span
            aria-hidden="true"
            className="bg-coral text-coral-foreground hidden size-11 items-center justify-center rounded-full font-extrabold md:flex"
          >
            {t.initials}
          </span>
          <span className="md:text-left">
            <strong>{t.author}</strong>
            <br className="hidden md:block" />
            <span className="text-muted-foreground">
              <span className="md:hidden"> · </span>
              {t.venue}
            </span>
          </span>
        </figcaption>
      </figure>
    </section>
  )
}

export { Testimonial }
