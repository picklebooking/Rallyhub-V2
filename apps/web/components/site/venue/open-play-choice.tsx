"use client"
import { useId } from "react"
import { Checkbox } from "@workspace/ui/components/checkbox"
function OpenPlayChoice({
  checked,
  onChange,
  disabled,
}: {
  checked: boolean
  onChange: (checked: boolean) => void
  disabled: boolean
}) {
  const id = useId()
  return (
    <label
      className="flex min-h-11 cursor-pointer items-center gap-2 text-sm font-semibold"
      htmlFor={id}
    >
      <Checkbox
        checked={checked}
        disabled={disabled}
        id={id}
        onCheckedChange={(value) => onChange(value === true)}
      />
      Make this an Open Play session
    </label>
  )
}
export { OpenPlayChoice }
