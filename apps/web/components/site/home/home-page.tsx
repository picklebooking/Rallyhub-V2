import { SiteFooter } from "@/components/site/shell/site-footer"
import { SiteHeader } from "@/components/site/shell/site-header"

import { Facilities } from "./facilities"
import { FinalCta } from "./final-cta"
import { Features } from "./features"
import { Hero } from "./hero"
import { HowItWorks } from "./how-it-works"
import { OpenPlayTonight } from "./open-play-tonight"
import { Testimonial } from "./testimonial"
import { Ticker } from "./ticker"
import { VenuesRail } from "./venues-rail"

function HomePage() {
  return (
    <>
      <SiteHeader
        announcement={{
          text: "New: Open Play join links. Share one link and your court fills itself →",
          shortText: "New: Open Play join links →",
          href: "/open-play",
        }}
      />
      <main className="site-theme bg-background text-foreground font-sans">
        <Hero />
        <Ticker />
        <Features />
        <OpenPlayTonight />
        <VenuesRail />
        <HowItWorks />
        <Facilities />
        <Testimonial />
        <FinalCta />
      </main>
      <SiteFooter />
    </>
  )
}

export { HomePage }
