import { SiteFooter } from "@/components/site/shell/site-footer"
import { SiteHeader } from "@/components/site/shell/site-header"

import { Directory } from "./directory"
import { FinalCta } from "./final-cta"
import { ForFacilities } from "./for-facilities"
import { HomeFilterProvider } from "./home-filter-context"
import { Hero } from "./hero"
import { ScrollMarquee } from "./scroll-fx"
import { HowItWorks } from "./how-it-works"
import { OpenPlayToday } from "./open-play-today"
import { StickyCtaBar } from "./sticky-cta-bar"
import { TodayBoard } from "./today-board"
import { VenuesRail } from "./venues-rail"

function HomePage() {
  return (
    <HomeFilterProvider>
      <SiteHeader
        announcement={{
          text: "Short a player? Share an Open Play link and fill the game",
          shortText: "Short a player? Try Open Play",
          href: "/open-play",
          more: [
            {
              text: "One account books courts at every venue on RallyHub",
              shortText: "One account, every venue",
              href: "/venues",
            },
            {
              text: "Pay the venue directly. The venue confirms your booking.",
              shortText: "Pay the venue directly",
              href: "/venues",
            },
          ],
        }}
      />
      <main className="site-theme bg-background font-sans text-foreground">
        <Hero />
        <OpenPlayToday />
        <TodayBoard />
        <VenuesRail />
        <Directory />
        <HowItWorks />
        <ScrollMarquee rows={["Book the court", "Fill the game"]} />
        <ForFacilities />
        <FinalCta />
      </main>
      {/* Bottom padding keeps the phone sticky bar off the footer's last row. */}
      <div className="pb-[calc(5.5rem+env(safe-area-inset-bottom))] md:pb-0">
        <SiteFooter />
      </div>
      <StickyCtaBar />
    </HomeFilterProvider>
  )
}

export { HomePage }
