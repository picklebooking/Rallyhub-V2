"use client"

import { Plus } from "lucide-react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"

import { Button } from "@workspace/ui/components/button"

import { CourtFields } from "@/components/venue-admin/courts/court-fields"
import {
  SectionBody,
  SectionCard,
  SectionHeader,
} from "@/components/venue-admin/ui"
import { useCreateCourt } from "@/hooks/venue-admin/use-courts"
import {
  courtDefaults,
  courtFormSchema,
  toCourtInput,
  type CourtFormValues,
} from "@/lib/validations/court"

const ID_PREFIX = "add-court"
const NAME_INPUT_ID = `${ID_PREFIX}-name`

type AddCourtFormProps = {
  venueId: string | undefined
}

function AddCourtForm({ venueId }: AddCourtFormProps): React.JSX.Element {
  const create = useCreateCourt(venueId ?? "")
  const form = useForm<CourtFormValues>({
    resolver: zodResolver(courtFormSchema),
    defaultValues: courtDefaults(),
  })

  return (
    <SectionCard aria-labelledby="add-court-title">
      <SectionHeader
        description="New courts are bookable as soon as you save, at your venue rate unless you make them premium with their own."
        id="add-court-title"
        title="Add a court"
      />
      <SectionBody>
        <form
          className="flex flex-col items-start gap-4"
          noValidate
          onSubmit={form.handleSubmit((values) => {
            if (!venueId) return
            create.mutate(toCourtInput(values), {
              onSuccess: () => form.reset(),
            })
          })}
        >
          <div className="w-full">
            <CourtFields form={form} idPrefix={ID_PREFIX} />
          </div>
          <Button
            className="h-[38px] rounded-lg"
            disabled={!venueId}
            isLoading={create.isPending}
            type="submit"
          >
            <Plus aria-hidden="true" className="size-4" />
            {create.isPending ? "Adding…" : "Add court"}
          </Button>
        </form>
      </SectionBody>
    </SectionCard>
  )
}

export { AddCourtForm, NAME_INPUT_ID }
