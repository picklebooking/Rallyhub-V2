import { SiteFooter } from "@/components/site/shell/site-footer"
import { SiteHeader } from "@/components/site/shell/site-header"

import { Directory } from "./directory"
import { FinalCta } from "./final-cta"
import { ForFacilities } from "./for-facilities"
import { HomeFilterProvider } from "./home-filter-context"
import { Hero } from "./hero"
import { HowItWorks } from "./how-it-works"
import { OpenPlayToday } from "./open-play-today"
import { SampleNote } from "./sample-note"
import { SlotPreview } from "./slot-preview"
import { SlotSelectionProvider } from "./slot-selection-context"
import { StickyCtaBar } from "./sticky-cta-bar"
import { VenuesRail } from "./venues-rail"

function HomePage() {
  return (
    <HomeFilterProvider>
      <SlotSelectionProvider>
        <SampleNote />
        <SiteHeader
          announcement={{
            text: "Open Play join links make it easy to invite players",
            shortText: "Invite players to Open Play",
            href: "/open-play",
          }}
        />
        <main className="site-theme bg-background font-sans text-foreground">
          <Hero />
          <OpenPlayToday />
          <SlotPreview />
          <VenuesRail />
          <Directory />
          <HowItWorks />
          <ForFacilities />
          <FinalCta />
        </main>
        {/* Bottom padding keeps the phone sticky bar off the footer's last row. */}
        <div className="pb-[calc(5.5rem+env(safe-area-inset-bottom))] md:pb-0">
          <SiteFooter />
        </div>
        <StickyCtaBar />
      </SlotSelectionProvider>
    </HomeFilterProvider>
  )
}

export { HomePage }
