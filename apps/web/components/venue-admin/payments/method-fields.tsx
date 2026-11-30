import { Input } from "@workspace/ui/components/input"

import { ComingSoonBadge, FormField } from "@/components/venue-admin/ui"

/** Account name and number inputs. Not backed yet, so always disabled. */
function MethodFields({
  prefix,
  hint,
}: {
  prefix: string
  hint?: string
}): React.JSX.Element {
  return (
    <div className="flex min-w-[260px] flex-1 flex-col gap-4">
      <FormField
        addon={<ComingSoonBadge />}
        htmlFor={`${prefix}-name`}
        label="Account name"
      >
        <Input
          aria-disabled="true"
          className="h-[38px] rounded-lg"
          disabled
          id={`${prefix}-name`}
          placeholder="—"
        />
      </FormField>
      <FormField
        addon={<ComingSoonBadge />}
        hint={hint}
        htmlFor={`${prefix}-number`}
        label="Mobile number"
      >
        <Input
          aria-disabled="true"
          className="h-[38px] rounded-lg"
          disabled
          id={`${prefix}-number`}
          placeholder="—"
        />
      </FormField>
    </div>
  )
}

export { MethodFields }
