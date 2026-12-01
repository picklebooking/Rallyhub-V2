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
import { useAddTeamMember } from "@/hooks/venue-admin/use-venue-team"
import {
  teamEmailSchema,
  type TeamEmailValues,
} from "@/lib/validations/venue-team"

type TeamInviteFormProps = {
  venueId: string
}

function TeamInviteForm({ venueId }: TeamInviteFormProps): React.JSX.Element {
  const add = useAddTeamMember(venueId)
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<TeamEmailValues>({
    resolver: zodResolver(teamEmailSchema),
    defaultValues: { email: "" },
  })

  return (
    <SectionCard aria-labelledby="inv-h">
      <SectionHeader
        description="They need a RallyHub account first. Access starts as soon as you add them, and no email is sent."
        id="inv-h"
        title="Add a teammate"
      />
      <SectionBody>
        <form
          className="flex flex-wrap items-end gap-4"
          noValidate
          onSubmit={handleSubmit((values) =>
            add.mutate(values.email, { onSuccess: () => reset() })
          )}
        >
          <FormField
            className="min-w-[260px] flex-1"
            error={errors.email?.message}
            htmlFor="team-email"
            label="Email address"
          >
            <Input
              autoComplete="off"
              className="h-[38px] rounded-lg"
              id="team-email"
              placeholder="name@example.com"
              type="email"
              {...register("email")}
            />
          </FormField>
          <FormField
            className="w-[180px]"
            htmlFor="team-role"
            label="Role"
          >
            <ComingSoon block>
              <Select disabled value="staff">
                <SelectTrigger
                  aria-disabled="true"
                  className="h-[38px] w-full rounded-lg"
                  id="team-role"
                >
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="site-theme font-workspace">
                  <SelectItem value="staff">Staff</SelectItem>
                </SelectContent>
              </Select>
            </ComingSoon>
          </FormField>
          <FormField
            className="w-[220px]"
            htmlFor="team-access"
            label="Access"
          >
            <ComingSoon block>
              <Select disabled value="venue">
                <SelectTrigger
                  aria-disabled="true"
                  className="h-[38px] w-full rounded-lg"
                  id="team-access"
                >
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="site-theme font-workspace">
                  <SelectItem value="venue">This venue only</SelectItem>
                </SelectContent>
              </Select>
            </ComingSoon>
          </FormField>
          <Button
            className="h-[38px] rounded-lg"
            isLoading={add.isPending}
            type="submit"
          >
            <Plus aria-hidden="true" className="size-[18px]" />
            {add.isPending ? "Adding…" : "Add teammate"}
          </Button>
        </form>
      </SectionBody>
    </SectionCard>
  )
}

export { TeamInviteForm }
