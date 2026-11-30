import { TriangleAlert } from "lucide-react"

import { Button } from "@workspace/ui/components/button"

import {
  IconTile,
  SectionBody,
  SectionCard,
  SectionFooter,
} from "@/components/venue-admin/ui"

type UnsavedBarProps = {
  labels: string[]
  isSaving: boolean
  /** Set when one of the two saves failed. */
  error: string | null
  onDiscard: () => void
}

/** Shown only while the form differs from what is saved. */
function UnsavedBar({
  labels,
  isSaving,
  error,
  onDiscard,
}: UnsavedBarProps): React.JSX.Element {
  const count = labels.length
  return (
    <SectionCard
      aria-label="Unsaved changes"
      className="border-primary"
      role="region"
    >
      <SectionBody className="flex items-center gap-3">
        <IconTile className="[&_svg]:size-[15px]" tone="warn">
          <TriangleAlert />
        </IconTile>
        <div className="min-w-0 flex-1">
          <b className="font-semibold">
            {count} unsaved {count === 1 ? "change" : "changes"}
          </b>
          <div className="text-[12.5px] text-muted-foreground">
            {labels.join(", ")}
          </div>
        </div>
      </SectionBody>
      {error ? (
        <p className="px-5 pb-4 text-xs text-bad" role="alert">
          {error}
        </p>
      ) : null}
      <SectionFooter className="justify-between">
        <Button
          className="h-9 rounded-lg px-3.5 text-[13px] font-medium"
          disabled={isSaving}
          onClick={onDiscard}
          type="button"
          variant="outline"
        >
          Discard
        </Button>
        <Button
          className="h-9 rounded-lg px-3.5 text-[13px] font-medium"
          isLoading={isSaving}
          type="submit"
        >
          {isSaving ? "Saving…" : "Save changes"}
        </Button>
      </SectionFooter>
    </SectionCard>
  )
}

export { UnsavedBar }
