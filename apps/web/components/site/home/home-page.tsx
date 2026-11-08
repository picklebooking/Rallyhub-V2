import { SiteFooter } from "@/components/site/shell/site-footer"
import { SiteHeader } from "@/components/site/shell/site-header"

import { Features } from "./features"
import { Hero } from "./hero"
import { HowItWorks } from "./how-it-works"
import { OpenPlayTonight } from "./open-play-tonight"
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
        {/* Task 5 inserts the remaining sections here, before the footer. */}
      </main>
      <SiteFooter />
    </>
  )
}

export { HomePage }
