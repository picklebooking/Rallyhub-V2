import { SiteFooter } from "@/components/site/shell/site-footer"
import { SiteHeader } from "@/components/site/shell/site-header"

import { Directory } from "./directory"
import { FinalCta } from "./final-cta"
import { GamesSection } from "./games-section"
import { HomeFilterProvider } from "./home-filter-context"
import { Hero } from "./hero"
import { HowItWorks } from "./how-it-works"
import { OpenPlayToday } from "./open-play-today"
import { SlotPreview } from "./slot-preview"
import { Ticker } from "./ticker"
import { VenuesRail } from "./venues-rail"

function HomePage() {
  return (
    <>
      <SiteHeader
        announcement={{
          text: "Open Play join links make it easy to invite players",
          shortText: "Invite players to Open Play",
          href: "/open-play",
        }}
      />
      <main className="site-theme bg-background font-sans text-foreground">
        <HomeFilterProvider>
          <Hero />
          <OpenPlayToday />
          <Ticker />
          <VenuesRail />
          <Directory />
          <SlotPreview />
          <GamesSection />
          <HowItWorks />
          <FinalCta />
        </HomeFilterProvider>
      </main>
      <SiteFooter />
    </>
  )
}

export { HomePage }
