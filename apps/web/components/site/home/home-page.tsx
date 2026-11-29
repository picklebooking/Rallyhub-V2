import { SiteFooter } from "@/components/site/shell/site-footer"
import { SiteHeader } from "@/components/site/shell/site-header"

import { Facilities } from "./facilities"
import { FinalCta } from "./final-cta"
import { Features } from "./features"
import { Hero } from "./hero"
import { HowItWorks } from "./how-it-works"
import { Ticker } from "./ticker"
import { VenuesRail } from "./venues-rail"

function HomePage() {
  return (
    <>
      <SiteHeader
        announcement={{
          text: "Open Play join links make it easy to invite players →",
          shortText: "Invite players to Open Play →",
          href: "/open-play",
        }}
      />
      <main className="site-theme bg-background font-sans text-foreground">
        <Hero />
        <Ticker />
        <Features />
        <VenuesRail />
        <HowItWorks />
        <Facilities />
        <FinalCta />
      </main>
      <SiteFooter />
    </>
  )
}

export { HomePage }
