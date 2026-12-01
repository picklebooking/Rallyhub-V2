import { Download, Eye, QrCode } from "lucide-react"

import { Button } from "@workspace/ui/components/button"

import { ComingSoon, SectionCard } from "@/components/venue-admin/ui"

type PosterTemplateCardProps = {
  title: string
  tagline: string
  description: string
}

/**
 * One print poster template. The QR is a neutral placeholder: real codes and
 * PDF export arrive with the collaterals backend.
 */
function PosterTemplateCard({
  title,
  tagline,
  description,
}: PosterTemplateCardProps): React.JSX.Element {
  return (
    <SectionCard aria-label={title} className="flex flex-col gap-4 p-4">
      <div className="flex aspect-[4/5] flex-col items-center justify-center gap-4 rounded-lg bg-hero px-6 py-8 text-center text-hero-foreground">
        <span className="font-heading text-lg font-semibold">RallyHub</span>
        {/* QR codes print dark on white in either theme, so this tile stays white. */}
        <div
          aria-hidden="true"
          className="grid size-32 place-items-center rounded-lg bg-white text-black"
        >
          <QrCode className="size-20" strokeWidth={1.5} />
        </div>
        <span className="text-[13px] text-hero-muted">{tagline}</span>
      </div>
      <div className="min-w-0">
        <h2 className="font-heading text-[15px] leading-[1.3] font-semibold">
          {title}
        </h2>
        <p className="mt-0.5 text-[12.5px] text-muted-foreground">
          {description}
        </p>
      </div>
      <div className="mt-auto flex flex-wrap gap-2">
        <ComingSoon>
          <Button
            aria-disabled="true"
            className="h-9 gap-2 rounded-lg px-3.5 text-[13px] font-medium"
            disabled
            type="button"
            variant="outline"
          >
            <Eye className="size-4" />
            Preview
          </Button>
        </ComingSoon>
        <ComingSoon>
          <Button
            aria-disabled="true"
            className="h-9 gap-2 rounded-lg px-3.5 text-[13px] font-medium"
            disabled
            type="button"
            variant="outline"
          >
            <Download className="size-4" />
            Download PDF
          </Button>
        </ComingSoon>
      </div>
    </SectionCard>
  )
}

export { PosterTemplateCard }
