"use client"

import { useState } from "react"
import { zodResolver } from "@hookform/resolvers/zod"
import { Controller, useForm, useWatch } from "react-hook-form"
import type { VenueClosure } from "@workspace/shared"

import { Button } from "@workspace/ui/components/button"
import { DialogFooter } from "@workspace/ui/components/dialog"
import { Input } from "@workspace/ui/components/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@workspace/ui/components/select"
import { Switch } from "@workspace/ui/components/switch"
import { Textarea } from "@workspace/ui/components/textarea"
import { cn } from "@workspace/ui/lib/utils"

import { FormField } from "@/components/venue-admin/ui"
import {
  DIALOG_BTN,
  DIALOG_BTN_OUTLINE,
  DIALOG_FIELD,
  DIALOG_FOOTER,
} from "@/components/venue-admin/ui/dialog-styles"
import { useSaveVenueClosure } from "@/hooks/venue-admin/use-venue-closures"
import { getApiErrorMessage } from "@/lib/api/api-error"
import { ClosureConflictError } from "@/lib/api/venue-closures"
import {
  REASONS,
  REASON_LABEL,
  TIME_OPTIONS,
  closureDefaults,
  closureSchema,
  toClosureRequest,
  type ClosureFormValues,
} from "@/lib/validations/venue-closure"

import type { CourtOption } from "./calendar-toolbar"
import { ClosureCourtPicker } from "./closure-court-picker"

type ClosureFormProps = {
  venueId: string
  timezone: string
  courts: readonly CourtOption[]
  defaultDate: string
  closure: VenueClosure | null
  onDone: () => void
}

type SubmitProblem = { message: string; references: string[] }

/** Select triggers and inputs share the dialog field look at the workspace 38px height. */
const FIELD_CONTROL = cn(DIALOG_FIELD, "h-[38px] w-full text-[13px]")
/** 12px between a field's label and its control. */
const FIELD_GAP = "gap-3"

function ClosureForm({
  venueId,
  timezone,
  courts,
  defaultDate,
  closure,
  onDone,
}: ClosureFormProps): React.JSX.Element {
  const save = useSaveVenueClosure(venueId)
  const [problem, setProblem] = useState<SubmitProblem | null>(null)
  const form = useForm<ClosureFormValues>({
    resolver: zodResolver(closureSchema),
    defaultValues: closureDefaults(defaultDate, closure ?? undefined, timezone),
  })
  const { control, register, formState } = form
  const errors = formState.errors
  const scope = useWatch({ control, name: "scope" })
  const allDay = useWatch({ control, name: "allDay" })

  const onSubmit = form.handleSubmit(async (values) => {
    setProblem(null)
    try {
      await save.mutateAsync({
        closureId: closure?.id,
        input: toClosureRequest(values),
      })
      onDone()
    } catch (error: unknown) {
      setProblem(
        error instanceof ClosureConflictError
          ? { message: error.message, references: error.references }
          : {
              message: getApiErrorMessage(error, "Couldn’t save this closure."),
              references: [],
            }
      )
    }
  })

  const timeSelect = (
    name: "startTime" | "endTime",
    label: string
  ): React.JSX.Element => (
    <FormField
      className={FIELD_GAP}
      error={errors[name]?.message}
      htmlFor={`closure-${name}`}
      label={label}
    >
      <Controller
        control={control}
        name={name}
        render={({ field }) => (
          <Select onValueChange={field.onChange} value={field.value}>
            <SelectTrigger className={FIELD_CONTROL} id={`closure-${name}`}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent className="site-theme font-workspace">
              {TIME_OPTIONS.filter(
                (time) => name === "endTime" || time !== "24:00"
              ).map((time) => (
                <SelectItem key={time} value={time}>
                  {time}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}
      />
    </FormField>
  )

  return (
    <form className="flex flex-col gap-6" noValidate onSubmit={onSubmit}>
      <div className="grid gap-6 sm:grid-cols-2 sm:gap-4">
        <FormField
          className={FIELD_GAP}
          htmlFor="closure-scope"
          label="Applies to"
        >
          <Controller
            control={control}
            name="scope"
            render={({ field }) => (
              <Select onValueChange={field.onChange} value={field.value}>
                <SelectTrigger className={FIELD_CONTROL} id="closure-scope">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="site-theme font-workspace">
                  <SelectItem value="COURTS">Specific courts</SelectItem>
                  <SelectItem value="VENUE">Whole venue</SelectItem>
                </SelectContent>
              </Select>
            )}
          />
        </FormField>
        <FormField
          className={FIELD_GAP}
          htmlFor="closure-reason"
          label="Reason"
        >
          <Controller
            control={control}
            name="reason"
            render={({ field }) => (
              <Select onValueChange={field.onChange} value={field.value}>
                <SelectTrigger className={FIELD_CONTROL} id="closure-reason">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="site-theme font-workspace">
                  {REASONS.map((reason) => (
                    <SelectItem key={reason} value={reason}>
                      {REASON_LABEL[reason]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          />
        </FormField>
      </div>

      {scope === "COURTS" ? (
        <FormField
          className={FIELD_GAP}
          error={errors.courtIds?.message}
          htmlFor="closure-court-group"
          label="Courts"
        >
          <Controller
            control={control}
            name="courtIds"
            render={({ field }) => (
              <ClosureCourtPicker
                courts={courts}
                onChange={field.onChange}
                value={field.value}
              />
            )}
          />
        </FormField>
      ) : null}

      <FormField
        className={FIELD_GAP}
        error={errors.localDate?.message}
        htmlFor="closure-date"
        label="Date"
      >
        <Input
          className={FIELD_CONTROL}
          id="closure-date"
          type="date"
          {...register("localDate")}
        />
      </FormField>

      <div className="flex items-center justify-between gap-3 rounded-lg border border-border bg-surface-2 px-4 py-3">
        <label className="text-[13px] font-medium" htmlFor="closure-all-day">
          All day
        </label>
        <Controller
          control={control}
          name="allDay"
          render={({ field }) => (
            <Switch
              checked={field.value}
              id="closure-all-day"
              onCheckedChange={field.onChange}
            />
          )}
        />
      </div>

      {allDay ? null : (
        <div className="grid gap-6 sm:grid-cols-2 sm:gap-4">
          {timeSelect("startTime", "From")}
          {timeSelect("endTime", "Until")}
        </div>
      )}

      <FormField
        className={FIELD_GAP}
        error={errors.note?.message}
        hint="Shown on the calendar. Optional."
        htmlFor="closure-note"
        label="Note"
      >
        <Textarea
          className={cn(DIALOG_FIELD, "min-h-24 text-[13px]")}
          id="closure-note"
          maxLength={500}
          {...register("note")}
        />
      </FormField>

      {problem ? (
        <div
          className="rounded-lg border border-bad/30 bg-bad-soft px-4 py-3 text-[13px] text-bad"
          role="alert"
        >
          <p className="font-medium">{problem.message}</p>
          {problem.references.length > 0 ? (
            <p className="mt-1">
              Affected bookings: {problem.references.join(", ")}
            </p>
          ) : null}
        </div>
      ) : null}

      <DialogFooter className={DIALOG_FOOTER}>
        <Button
          className={DIALOG_BTN_OUTLINE}
          onClick={onDone}
          type="button"
          variant="outline"
        >
          Cancel
        </Button>
        <Button className={DIALOG_BTN} disabled={save.isPending} type="submit">
          {save.isPending
            ? "Saving…"
            : closure
              ? "Save changes"
              : "Add closure"}
        </Button>
      </DialogFooter>
    </form>
  )
}

export { ClosureForm }
