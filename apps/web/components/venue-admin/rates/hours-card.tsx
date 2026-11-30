"use client"

import { useFormContext } from "react-hook-form"

import { Button } from "@workspace/ui/components/button"

import { DayRow } from "@/components/venue-admin/rates/day-row"
import { SectionCard, SectionHeader } from "@/components/venue-admin/ui"
import type { RatesHoursValues } from "@/lib/validations/rates-hours"

function HoursCard(): React.JSX.Element {
  const { getValues, setValue } = useFormContext<RatesHoursValues>()

  const applyMondayToAll = (): void => {
    const [monday, ...rest] = getValues("days")
    if (!monday) return
    rest.forEach((_, i) => {
      const path = `days.${i + 1}` as const
      setValue(`${path}.open`, monday.open, { shouldDirty: true })
      setValue(`${path}.opensAt`, monday.opensAt, { shouldDirty: true })
      setValue(`${path}.closesAt`, monday.closesAt, { shouldDirty: true })
    })
  }

  return (
    <SectionCard aria-labelledby="oh-h">
      <SectionHeader
        actions={
          <Button
            className="h-[30px] rounded-[7px] px-2.5 text-xs font-medium"
            onClick={applyMondayToAll}
            type="button"
            variant="outline"
          >
            Apply Monday to all days
          </Button>
        }
        description="Players can only book inside these windows. A closing time at or before the opening time means you stay open past midnight."
        id="oh-h"
        title="Opening hours"
      />
      {[0, 1, 2, 3, 4, 5, 6].map((index) => (
        <DayRow index={index} key={index} />
      ))}
    </SectionCard>
  )
}

export { HoursCard }
