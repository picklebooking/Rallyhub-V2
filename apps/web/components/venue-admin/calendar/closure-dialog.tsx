"use client"

import { useState } from "react"
import { zodResolver } from "@hookform/resolvers/zod"
import { Controller, useForm, useWatch } from "react-hook-form"
import type { VenueClosure } from "@workspace/shared"

import { Button } from "@workspace/ui/components/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@workspace/ui/components/dialog"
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

import { FormField } from "@/components/venue-admin/ui"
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

type ClosureDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  venueId: string
  timezone: string
  courts: readonly CourtOption[]
  /** Prefilled date for a new closure. */
  defaultDate: string
  /** When set, the dialog edits this closure. */
  closure: VenueClosure | null
}

type SubmitProblem = { message: string; references: string[] }

function ClosureForm({
  venueId,
  timezone,
  courts,
  defaultDate,
  closure,
  onDone,
}: Omit<ClosureDialogProps, "open" | "onOpenChange"> & {
  onDone: () => void
}): React.JSX.Element {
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
      error={errors[name]?.message}
      htmlFor={`closure-${name}`}
      label={label}
    >
      <Controller
        control={control}
        name={name}
        render={({ field }) => (
          <Select onValueChange={field.onChange} value={field.value}>
            <SelectTrigger
              className="h-[38px] w-full rounded-lg"
              id={`closure-${name}`}
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent className="site-theme font-workspace">
              {TIME_OPTIONS.filter(
                (t) => name === "endTime" || t !== "24:00"
              ).map((t) => (
                <SelectItem key={t} value={t}>
                  {t}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}
      />
    </FormField>
  )

  return (
    <form className="flex flex-col gap-4" noValidate onSubmit={onSubmit}>
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField htmlFor="closure-scope" label="Applies to">
          <Controller
            control={control}
            name="scope"
            render={({ field }) => (
              <Select onValueChange={field.onChange} value={field.value}>
                <SelectTrigger
                  className="h-[38px] w-full rounded-lg"
                  id="closure-scope"
                >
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
        <FormField htmlFor="closure-reason" label="Reason">
          <Controller
            control={control}
            name="reason"
            render={({ field }) => (
              <Select onValueChange={field.onChange} value={field.value}>
                <SelectTrigger
                  className="h-[38px] w-full rounded-lg"
                  id="closure-reason"
                >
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
        error={errors.localDate?.message}
        htmlFor="closure-date"
        label="Date"
      >
        <Input
          className="h-[38px] rounded-lg"
          id="closure-date"
          type="date"
          {...register("localDate")}
        />
      </FormField>

      <div className="flex items-center justify-between gap-3">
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
        <div className="grid gap-4 sm:grid-cols-2">
          {timeSelect("startTime", "From")}
          {timeSelect("endTime", "Until")}
        </div>
      )}

      <FormField
        error={errors.note?.message}
        hint="Shown on the calendar. Optional."
        htmlFor="closure-note"
        label="Note"
      >
        <Textarea
          className="min-h-[72px] rounded-lg"
          id="closure-note"
          maxLength={500}
          {...register("note")}
        />
      </FormField>

      {problem ? (
        <div
          className="rounded-lg border border-bad/30 bg-bad-soft px-3.5 py-3 text-[13px] text-bad"
          role="alert"
        >
          <p className="font-semibold">{problem.message}</p>
          {problem.references.length > 0 ? (
            <p className="mt-1">
              Affected bookings: {problem.references.join(", ")}
            </p>
          ) : null}
        </div>
      ) : null}

      <DialogFooter>
        <Button
          className="rounded-lg"
          onClick={onDone}
          type="button"
          variant="outline"
        >
          Cancel
        </Button>
        <Button className="rounded-lg" disabled={save.isPending} type="submit">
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

/** Create or edit a closure; the form remounts each time the dialog opens. */
function ClosureDialog({
  open,
  onOpenChange,
  ...rest
}: ClosureDialogProps): React.JSX.Element {
  return (
    <Dialog onOpenChange={onOpenChange} open={open}>
      <DialogContent className="site-theme font-workspace max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>
            {rest.closure ? "Edit closure" : "Block court"}
          </DialogTitle>
          <DialogDescription>
            Closed courts can’t be booked. Existing bookings in the window must
            be resolved first.
          </DialogDescription>
        </DialogHeader>
        <ClosureForm {...rest} onDone={() => onOpenChange(false)} />
      </DialogContent>
    </Dialog>
  )
}

export { ClosureDialog }
