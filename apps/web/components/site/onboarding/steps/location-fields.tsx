"use client"

import { useFormContext, useWatch } from "react-hook-form"

import { Field, FieldLabel } from "@workspace/ui/components/field"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@workspace/ui/components/select"

import { SELECT_TRIGGER_CLASS } from "@/components/site/onboarding/onboard-steps"
import { usePsgc } from "@/hooks/use-psgc"
import {
  cityOptions,
  provinceOptions,
  regionOptions,
  type Option,
} from "@/lib/ph/psgc"
import type { OnboardValues } from "@/lib/validations/onboard"

function PickOne({
  id,
  label,
  placeholder,
  options,
  value,
  disabled,
  onChange,
}: {
  id: string
  label: string
  placeholder: string
  options: Option[]
  value: string
  disabled: boolean
  onChange: (code: string) => void
}) {
  return (
    <Field>
      <FieldLabel htmlFor={id}>
        {label}{" "}
        <span className="font-normal text-muted-foreground">(optional)</span>
      </FieldLabel>
      <Select disabled={disabled} onValueChange={onChange} value={value}>
        <SelectTrigger className={SELECT_TRIGGER_CLASS} id={id}>
          <SelectValue placeholder={placeholder} />
        </SelectTrigger>
        <SelectContent>
          {options.map((option) => (
            <SelectItem key={option.code} value={option.code}>
              {option.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </Field>
  )
}

/**
 * Region, then province, then city or municipality, from the PSA's PSGC list.
 * Each choice clears the ones below it. NCR has no province, so its one
 * province-level choice ("Metro Manila") is picked for the owner.
 */
function LocationFields() {
  const form = useFormContext<OnboardValues>()
  const data = usePsgc()
  const [regionCode, provinceCode, cityCode] = useWatch({
    control: form.control,
    name: ["venue.regionCode", "venue.provinceCode", "venue.cityCode"],
  })
  const set = (
    name:
      | "venue.regionCode"
      | "venue.provinceCode"
      | "venue.cityCode"
      | "venue.city",
    value: string
  ) => form.setValue(name, value, { shouldDirty: true })

  const regions = data ? regionOptions(data) : []
  const provinces = data && regionCode ? provinceOptions(data, regionCode) : []
  const cities =
    data && regionCode && provinceCode
      ? cityOptions(data, regionCode, provinceCode)
      : []

  function pickRegion(code: string) {
    set("venue.regionCode", code)
    set("venue.cityCode", "")
    set("venue.city", "")
    const only = data ? provinceOptions(data, code) : []
    set("venue.provinceCode", only.length === 1 ? only[0]!.code : "")
  }

  function pickProvince(code: string) {
    set("venue.provinceCode", code)
    set("venue.cityCode", "")
    set("venue.city", "")
  }

  function pickCity(code: string) {
    set("venue.cityCode", code)
    set("venue.city", cities.find((city) => city.code === code)?.name ?? "")
  }

  const loading = data === null
  return (
    <div className="grid gap-4">
      <PickOne
        disabled={loading}
        id="onboard-region"
        label="Region"
        onChange={pickRegion}
        options={regions}
        placeholder={loading ? "Loading regions…" : "Select region…"}
        value={regionCode}
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <PickOne
          disabled={loading || !regionCode}
          id="onboard-province"
          label="Province"
          onChange={pickProvince}
          options={provinces}
          placeholder="Select province…"
          value={provinceCode}
        />
        <PickOne
          disabled={loading || !provinceCode}
          id="onboard-city"
          label="City / Municipality"
          onChange={pickCity}
          options={cities}
          placeholder="Select city…"
          value={cityCode}
        />
      </div>
    </div>
  )
}

export { LocationFields }
