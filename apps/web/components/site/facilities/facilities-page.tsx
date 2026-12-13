"use client"

import { MotionConfig } from "framer-motion"

import { ScrollMarquee } from "@/components/site/home/scroll-fx"
import { SiteFooter } from "@/components/site/shell/site-footer"
import { SiteHeader } from "@/components/site/shell/site-header"

import { CompareStory } from "./compare-story"
import { DashboardPreview } from "./dashboard-preview"
import { Faq } from "./faq"
import { FacilitiesHero } from "./hero"
import { JoiningSteps } from "./joining-steps"
import { RequestForm } from "./request-form"

function FacilitiesPage(): React.JSX.Element {
  return (
    <MotionConfig reducedMotion="user">
      <SiteHeader active="facilities" variant="compact" />
      <main className="site-theme bg-background font-sans text-foreground">
        <FacilitiesHero />
        <CompareStory />
        <ScrollMarquee
          rows={["One screen, every court", "No more chat bookings"]}
        />
        <DashboardPreview />
        <JoiningSteps />
        <Faq />
        <RequestForm />
      </main>
      <SiteFooter />
    </MotionConfig>
  )
}

export { FacilitiesPage }
