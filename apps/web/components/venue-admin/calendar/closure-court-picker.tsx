import { Checkbox } from "@workspace/ui/components/checkbox"

import type { CourtOption } from "./calendar-toolbar"

type ClosureCourtPickerProps = {
  courts: readonly CourtOption[]
  value: string[]
  onChange: (courtIds: string[]) => void
}

/** Multi-select of the venue's courts for a court-scoped closure. */
function ClosureCourtPicker({
  courts,
  value,
  onChange,
}: ClosureCourtPickerProps): React.JSX.Element {
  const toggle = (courtId: string, checked: boolean): void =>
    onChange(
      checked ? [...value, courtId] : value.filter((id) => id !== courtId)
    )
  return (
    <div
      aria-label="Courts"
      className="grid grid-cols-1 gap-x-6 gap-y-3 rounded-lg border border-border bg-card px-4 py-3.5 sm:grid-cols-2"
      role="group"
    >
      {courts.map((court) => {
        const id = `closure-court-${court.courtId}`
        return (
          <label
            className="flex items-center gap-2.5 text-[13px] font-medium"
            htmlFor={id}
            key={court.courtId}
          >
            <Checkbox
              checked={value.includes(court.courtId)}
              id={id}
              onCheckedChange={(checked) =>
                toggle(court.courtId, checked === true)
              }
            />
            {court.name}
          </label>
        )
      })}
    </div>
  )
}

export { ClosureCourtPicker }
