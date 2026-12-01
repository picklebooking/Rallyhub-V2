"use client"

import { PosterTemplateCard } from "@/components/venue-admin/collaterals/poster-template-card"
import { useSelectedVenue } from "@/components/venue-admin/shell/use-selected-venue"
import { PageHeader } from "@/components/venue-admin/ui"

const TEMPLATES = [
  {
    title: "Court schedules",
    tagline: "Scan to see live court schedules",
    description: "QR poster for players to view the schedule.",
  },
  {
    title: "Smart QR",
    tagline: "Schedules, booking and Open Play",
    description: "One QR that opens your venue page with every action.",
  },
  {
    title: "Book a court",
    tagline: "Scan the QR. Book a court now.",
    description: "QR poster that goes straight to booking.",
  },
] as const

/** Print-ready poster templates for the selected venue. */
function CollateralsPage(): React.JSX.Element {
  const { venue } = useSelectedVenue()

  return (
    <>
      <PageHeader
        description="Print-ready posters with your venue QR code."
        eyebrow={venue?.name}
        title="Collaterals"
      />

      <section
        aria-label="Poster templates"
        className="grid gap-4 md:grid-cols-2 xl:grid-cols-3"
      >
        {TEMPLATES.map((template) => (
          <PosterTemplateCard key={template.title} {...template} />
        ))}
      </section>
    </>
  )
}

export { CollateralsPage }
