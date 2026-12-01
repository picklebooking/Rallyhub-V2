"use client"

import { Plus, Trash2 } from "lucide-react"
import { Controller, useFormContext } from "react-hook-form"

import { Button } from "@workspace/ui/components/button"

import { RateInput } from "@/components/venue-admin/rates/rate-input"
import { timeSelectOptions } from "@/components/venue-admin/rates/rates-view"
import { SelectField } from "@/components/venue-admin/rates/select-field"
import {
  ComingSoon,
  SectionHeader,
  StatusChip,
  TableCard,
  TD_CLASS,
  TH_CLASS,
  TR_CLASS,
} from "@/components/venue-admin/ui"
import { timeLabel } from "@/lib/venue-admin/booking-settings-form"
import type { RatesHoursValues } from "@/lib/validations/rates-hours"

function RemoveBand(): React.JSX.Element {
  return (
    <ComingSoon>
      <Button
        aria-disabled="true"
        aria-label="Remove band"
        className="size-7 rounded-lg"
        disabled
        size="icon"
        type="button"
        variant="ghost"
      >
        <Trash2 className="size-[15px]" />
      </Button>
    </ComingSoon>
  )
}

function StaticRate({ label }: { label: string }): React.JSX.Element {
  return (
    <ComingSoon block>
      <RateInput
        aria-disabled="true"
        aria-label={label}
        disabled
        placeholder="—"
        readOnly
        value=""
      />
    </ComingSoon>
  )
}

function BandName({ name }: { name: string }): React.JSX.Element {
  return <b className="font-semibold">{name}</b>
}

function RatesCard(): React.JSX.Element {
  const { control, register, formState, watch } =
    useFormContext<RatesHoursValues>()
  const { errors } = formState
  const eveningStart = watch("eveningStart")

  return (
    <TableCard
      header={
        <SectionHeader
          actions={
            <ComingSoon>
              <Button
                aria-disabled="true"
                className="h-[30px] gap-2 rounded-[7px] px-2.5 text-xs font-medium"
                disabled
                type="button"
                variant="outline"
              >
                <Plus className="size-[15px]" />
                Add rate band
              </Button>
            </ComingSoon>
          }
          description="Players pay the base rate, or the evening rate once the evening starts."
          id="rt-h"
          title="Hourly rates"
        />
      }
      label="Hourly rates"
    >
      <table className="w-full min-w-[680px]">
        <thead>
          <tr>
            <th className={TH_CLASS}>Band</th>
            <th className={TH_CLASS}>Days</th>
            <th className={TH_CLASS}>Hours</th>
            <th className={TH_CLASS}>Applies to</th>
            <th className={`${TH_CLASS} w-[170px] text-right`}>Per hour</th>
            <th className={`${TH_CLASS} w-12`}>
              <span className="sr-only">Remove</span>
            </th>
          </tr>
        </thead>
        <tbody>
          <tr className={TR_CLASS}>
            <td className={TD_CLASS}>
              <BandName name="Off-peak" />
            </td>
            <td className={TD_CLASS}>Every day</td>
            <td className={`${TD_CLASS} tabular-nums`}>
              Before {timeLabel(eveningStart)}
            </td>
            <td className={TD_CLASS}>
              <StatusChip noDot>All courts</StatusChip>
            </td>
            <td className={TD_CLASS}>
              <RateInput
                aria-label="Off-peak rate"
                error={errors.hourlyRate?.message}
                placeholder="800"
                {...register("hourlyRate")}
              />
            </td>
            <td className={TD_CLASS}>
              <RemoveBand />
            </td>
          </tr>
          <tr className={TR_CLASS}>
            <td className={TD_CLASS}>
              <BandName name="Peak" />
            </td>
            <td className={TD_CLASS}>Every day</td>
            <td className={TD_CLASS}>
              <div className="flex w-[200px] items-center gap-2">
                <Controller
                  control={control}
                  name="eveningStart"
                  render={({ field }) => (
                    <SelectField
                      className="w-[130px]"
                      invalid={!!errors.eveningStart}
                      label="Evening starts"
                      onChange={field.onChange}
                      options={timeSelectOptions(field.value)}
                      value={field.value}
                    />
                  )}
                />
                <span className="text-muted-foreground">to close</span>
              </div>
              {errors.eveningStart?.message ? (
                <p className="mt-1 text-xs text-bad" role="alert">
                  {errors.eveningStart.message}
                </p>
              ) : null}
            </td>
            <td className={TD_CLASS}>
              <StatusChip noDot>All courts</StatusChip>
            </td>
            <td className={TD_CLASS}>
              <RateInput
                aria-label="Peak rate"
                error={errors.eveningRate?.message}
                placeholder="Same as off-peak"
                {...register("eveningRate")}
              />
            </td>
            <td className={TD_CLASS}>
              <RemoveBand />
            </td>
          </tr>
          <tr className={TR_CLASS}>
            <td className={TD_CLASS}>
              <ComingSoon>
                <BandName name="Weekend" />
              </ComingSoon>
            </td>
            <td className={TD_CLASS}>Sat, Sun</td>
            <td className={TD_CLASS}>All day</td>
            <td className={TD_CLASS}>
              <StatusChip noDot>All courts</StatusChip>
            </td>
            <td className={TD_CLASS}>
              <StaticRate label="Weekend rate" />
            </td>
            <td className={TD_CLASS}>
              <RemoveBand />
            </td>
          </tr>
          <tr className={TR_CLASS}>
            <td className={TD_CLASS}>
              <ComingSoon>
                <BandName name="Court surcharge" />
              </ComingSoon>
            </td>
            <td className={TD_CLASS}>Every day</td>
            <td className={TD_CLASS}>All day</td>
            <td className={TD_CLASS}>
              <StatusChip noDot tone="primary">
                One court
              </StatusChip>
            </td>
            <td className={TD_CLASS}>
              <StaticRate label="Court surcharge" />
            </td>
            <td className={TD_CLASS}>
              <RemoveBand />
            </td>
          </tr>
        </tbody>
      </table>
    </TableCard>
  )
}

export { RatesCard }
