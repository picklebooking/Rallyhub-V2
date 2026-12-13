"use client"

import { useState } from "react"
import { zodResolver } from "@hookform/resolvers/zod"
import { Send } from "lucide-react"
import { Controller, useForm, useWatch } from "react-hook-form"
import type { CreateTeamInviteResponse } from "@workspace/shared"

import { Button } from "@workspace/ui/components/button"
import { Input } from "@workspace/ui/components/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@workspace/ui/components/select"

import { InviteLinkDialog } from "@/components/venue-admin/team/invite-link-dialog"
import {
  FormField,
  SectionBody,
  SectionCard,
  SectionHeader,
} from "@/components/venue-admin/ui"
import { useInviteTeammate } from "@/hooks/venue-admin/use-venue-team"
import {
  teamInviteSchema,
  type TeamInviteValues,
} from "@/lib/validations/venue-team"

function TeamInviteForm({ venueId }: { venueId: string }): React.JSX.Element {
  const invite = useInviteTeammate(venueId)
  const [result, setResult] = useState<CreateTeamInviteResponse | null>(null)
  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<TeamInviteValues>({
    resolver: zodResolver(teamInviteSchema),
    defaultValues: { email: "", role: "STAFF" },
  })
  const role = useWatch({ control, name: "role" })

  return (
    <SectionCard aria-labelledby="inv-h">
      <SectionHeader
        description="We email them a link. They get access once they accept it, after signing in with that email."
        id="inv-h"
        title="Invite a teammate"
      />
      <SectionBody>
        <form
          className={`flex flex-wrap items-end gap-4 ${errors.email ? "pb-5" : ""}`}
          noValidate
          onSubmit={handleSubmit((values) =>
            invite.mutate(values, {
              onSuccess: (created) => {
                setResult(created)
                reset()
              },
            })
          )}
        >
          <FormField
            className="min-w-[260px] flex-1"
            error={errors.email?.message}
            floatError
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
            className="w-[240px] max-w-full"
            htmlFor="team-role"
            label="Role"
          >
            <Controller
              control={control}
              name="role"
              render={({ field }) => (
                <Select onValueChange={field.onChange} value={field.value}>
                  <SelectTrigger
                    className="h-[38px] w-full rounded-lg"
                    id="team-role"
                  >
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="site-theme font-workspace">
                    <SelectItem value="STAFF">Staff, this venue</SelectItem>
                    <SelectItem value="OWNER">Owner, whole business</SelectItem>
                  </SelectContent>
                </Select>
              )}
            />
          </FormField>
          <Button
            className="h-[38px] rounded-lg"
            isLoading={invite.isPending}
            type="submit"
          >
            <Send aria-hidden="true" className="size-[18px]" />
            Send invite
          </Button>
        </form>
        {role === "OWNER" ? (
          <p className="mt-3 text-[13px] text-warn">
            Owners control every venue, the team and payments, and can remove
            you.
          </p>
        ) : null}
      </SectionBody>
      <InviteLinkDialog
        onClose={() => {
          setResult(null)
          invite.reset()
        }}
        result={result}
      />
    </SectionCard>
  )
}

export { TeamInviteForm }
