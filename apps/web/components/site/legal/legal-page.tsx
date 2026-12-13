import type { ReactNode } from "react"

import { SiteFooter } from "@/components/site/shell/site-footer"
import { SiteHeader } from "@/components/site/shell/site-header"

type LegalSection = {
  id: string
  title: string
  body: ReactNode
}

type LegalPageProps = {
  eyebrow: string
  title: string
  intro: string
  lastUpdated: string
  sections: LegalSection[]
}

function LegalPage({ eyebrow, title, intro, lastUpdated, sections }: LegalPageProps) {
  return (
    <div className="site-theme min-h-svh bg-background font-sans text-foreground">
      <SiteHeader />
      <main className="mx-auto max-w-[1280px] px-4 pb-20 md:px-8">
        <header className="rh-fade pt-10 md:pt-14">
          <p className="text-muted-foreground text-[12.5px] font-semibold tracking-[0.08em] uppercase">
            {eyebrow}
          </p>
          <h1 className="font-heading mt-2 text-3xl font-semibold tracking-normal md:text-4xl">
            {title}
          </h1>
          <p className="text-muted-foreground mt-3 max-w-[62ch] text-base leading-relaxed">
            {intro}
          </p>
          <p className="text-muted-foreground mt-2 text-sm">Last updated {lastUpdated}</p>
        </header>

        <div className="mt-10 grid gap-10 md:grid-cols-[220px_minmax(0,1fr)] md:gap-14">
          <nav aria-label="On this page" className="hidden md:block">
            <ol className="sticky top-24 grid gap-2 text-sm">
              {sections.map((section, index) => (
                <li key={section.id}>
                  <a
                    className="text-muted-foreground hover:text-foreground outline-none transition-colors focus-visible:underline"
                    href={`#${section.id}`}
                  >
                    {index + 1}. {section.title}
                  </a>
                </li>
              ))}
            </ol>
          </nav>

          <div className="grid max-w-[72ch] gap-9">
            {sections.map((section, index) => (
              <section aria-labelledby={section.id} className="scroll-mt-24" key={section.id}>
                <h2 className="font-heading text-xl font-semibold" id={section.id}>
                  {index + 1}. {section.title}
                </h2>
                <div className="text-muted-foreground mt-3 grid gap-3 text-[15px] leading-relaxed [&_a]:text-foreground [&_a]:underline [&_li]:ml-5 [&_li]:list-disc [&_strong]:text-foreground">
                  {section.body}
                </div>
              </section>
            ))}
          </div>
        </div>
      </main>
      <SiteFooter />
    </div>
  )
}

export { LegalPage }
export type { LegalSection }
