"use client"

import { Plus } from "lucide-react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"

import { Button } from "@workspace/ui/components/button"
import { Input } from "@workspace/ui/components/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@workspace/ui/components/select"

import {
  ComingSoon,
  FormField,
  SectionBody,
  SectionCard,
  SectionHeader,
} from "@/components/venue-admin/ui"
import { useCreateCourt } from "@/hooks/venue-admin/use-courts"
import {
  COURT_NAME_MAX,
  courtNameSchema,
  type CourtNameValues,
} from "@/lib/validations/court"

const NAME_INPUT_ID = "add-court-name"

type AddCourtFormProps = {
  venueId: string | undefined
}

function AddCourtForm({ venueId }: AddCourtFormProps): React.JSX.Element {
  const create = useCreateCourt(venueId ?? "")
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<CourtNameValues>({
    resolver: zodResolver(courtNameSchema),
    defaultValues: { name: "" },
  })

  return (
    <SectionCard aria-labelledby="add-court-title">
      <SectionHeader
        description="New courts are bookable as soon as you save, using your venue's default rates."
        id="add-court-title"
        title="Add a court"
      />
      <SectionBody>
        <form
          className={`flex flex-wrap items-end gap-4 ${errors.name ? "pb-5" : ""}`}
          noValidate
          onSubmit={handleSubmit((values) => {
            if (!venueId) return
            create.mutate(values.name, { onSuccess: () => reset() })
          })}
        >
          <FormField
            className="min-w-[220px] flex-1"
            error={errors.name?.message}
            floatError
            htmlFor={NAME_INPUT_ID}
            label="Court name"
          >
            <Input
              className="h-[38px] rounded-lg"
              id={NAME_INPUT_ID}
              maxLength={COURT_NAME_MAX}
              placeholder="Court 5"
              {...register("name")}
            />
          </FormField>
          <FormField
            className="w-[180px]"
            htmlFor="add-court-surface"
            label="Surface"
          >
            <ComingSoon block>
              <Select disabled>
                <SelectTrigger
                  aria-disabled="true"
                  className="h-[38px] w-full rounded-lg"
                  id="add-court-surface"
                >
                  <SelectValue placeholder="Hard court" />
                </SelectTrigger>
                <SelectContent className="site-theme font-workspace">
                  <SelectItem value="hard">Hard court</SelectItem>
                </SelectContent>
              </Select>
            </ComingSoon>
          </FormField>
          <FormField
            className="w-[160px]"
            htmlFor="add-court-setting"
            label="Setting"
          >
            <ComingSoon block>
              <Select disabled>
                <SelectTrigger
                  aria-disabled="true"
                  className="h-[38px] w-full rounded-lg"
                  id="add-court-setting"
                >
                  <SelectValue placeholder="Indoor" />
                </SelectTrigger>
                <SelectContent className="site-theme font-workspace">
                  <SelectItem value="indoor">Indoor</SelectItem>
                </SelectContent>
              </Select>
            </ComingSoon>
          </FormField>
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
