"use client"

import { useState } from "react"
import { DownloadIcon, PlusIcon } from "lucide-react"

import { Button } from "@workspace/ui/components/button"

import {
  ComingSoonBadge,
  PageHeader,
  SegmentedControl,
} from "@/components/venue-admin/ui"
import {
  BTN,
  BTN_OUTLINE,
} from "@/components/venue-admin/overview/button-styles"

type Period = "today" | "7d" | "28d"

const PERIODS = [
  { value: "today", label: "Today" },
  { value: "7d", label: "7 days" },
  { value: "28d", label: "28 days" },
] as const

/**
 * Title block and page actions. The dashboard is a single-day view, so the
 * period switch, Export and Add booking have no backend yet and stay disabled.
 */
function OverviewHeader({
  eyebrow,
  venueName,
}: {
  eyebrow: string
  venueName: string | undefined
}): React.JSX.Element {
  const [period] = useState<Period>("today")
  return (
    <PageHeader
      actions={
        <>
          <SegmentedControl
            disabled
            label="Period"
            onChange={() => undefined}
            options={PERIODS}
            value={period}
          />
          <ComingSoonBadge />
          <Button
            aria-disabled="true"
            className={BTN_OUTLINE}
            disabled
            type="button"
            variant="outline"
          >
            <DownloadIcon aria-hidden="true" />
            Export
            <ComingSoonBadge />
          </Button>
          <Button aria-disabled="true" className={BTN} disabled type="button">
            <PlusIcon aria-hidden="true" />
            Add booking
            <ComingSoonBadge />
          </Button>
        </>
      }
      description={`How ${venueName ?? "your venue"} is doing today.`}
      eyebrow={eyebrow}
      title="Overview"
    />
  )
}

export { OverviewHeader }
