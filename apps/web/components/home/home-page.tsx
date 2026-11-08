"use client"

import { FacilityPartnersCta } from "@/components/home/facility-partners-cta"
import { FeaturedFacilities } from "@/components/home/featured-facilities"
import { HowItWorks } from "@/components/home/how-it-works"
import { LandingHero } from "@/components/home/landing-hero"
import { MetricsTestimonials } from "@/components/home/metrics-testimonials"
import { TodaysOpenings } from "@/components/home/todays-openings"
import { SiteFooter } from "@/components/site/shell/site-footer"
import { SiteHeader } from "@/components/site/shell/site-header"

export function HomePage() {
  return (
    <>
      <SiteHeader announcement={{ shortText: "New: Open Play join links →", text: "New: Open Play join links. Share one link and your court fills itself →", href: "/open-play" }} />
      <main className="bg-background text-foreground min-h-svh">
        <LandingHero />
        <TodaysOpenings />
        <FeaturedFacilities />
        <HowItWorks />
        <FacilityPartnersCta />
        <MetricsTestimonials />
      </main>
      <SiteFooter />
    </>
  )
}
