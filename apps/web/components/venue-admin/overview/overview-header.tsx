"use client"

import { useState } from "react"
import { DownloadIcon, PlusIcon } from "lucide-react"

import { Button } from "@workspace/ui/components/button"

import {
  ComingSoon,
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
 * period switch and Export have no backend yet and stay disabled.
 */
function OverviewHeader({
  eyebrow,
  venueName,
  onAddBooking,
}: {
  eyebrow: string
  venueName: string | undefined
  /** Absent until the venue has a time zone and an active court. */
  onAddBooking: (() => void) | undefined
}): React.JSX.Element {
  const [period] = useState<Period>("today")
  return (
    <PageHeader
      actions={
        <>
          <ComingSoon>
            <SegmentedControl
              disabled
              label="Period"
              onChange={() => undefined}
              options={PERIODS}
              value={period}
            />
          </ComingSoon>
          <ComingSoon>
            <Button
              aria-disabled="true"
              className={BTN_OUTLINE}
              disabled
              type="button"
              variant="outline"
            >
              <DownloadIcon aria-hidden="true" />
              Export
            </Button>
          </ComingSoon>
          <Button
            className={BTN}
            disabled={!onAddBooking}
            onClick={onAddBooking}
            type="button"
          >
            <PlusIcon aria-hidden="true" />
            Add booking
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
