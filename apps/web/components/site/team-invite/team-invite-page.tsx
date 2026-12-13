"use client"

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { CircleAlertIcon, UsersIcon } from "lucide-react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { toast } from "sonner"

import { Button } from "@workspace/ui/components/button"

import { AuthStatusPage } from "@/components/site/auth/auth-status-page"
import { managedVenuesKey } from "@/hooks/venue-admin/use-venue-admin"
import { getApiErrorMessage } from "@/lib/api/api-error"
import { acceptTeamInvite, previewTeamInvite } from "@/lib/api/venue-team"
import { authClient } from "@/lib/auth/auth-client"
import { inviteView, type InviteView } from "@/lib/team/invite-view"
import { withVenueParam } from "@/lib/venue-admin/selected-venue"

const PRIMARY =
  "h-14 w-full rounded-full border-transparent bg-primary text-base font-semibold text-primary-foreground shadow-none hover:border-transparent hover:bg-primary/90 min-[860px]:h-[54px]"
const SECONDARY =
  "h-14 w-full rounded-full text-base font-medium min-[860px]:h-[54px]"

const DEAD: Partial<
  Record<InviteView, { title: string; description: string }>
> = {
  invalid: {
    title: "This invite link doesn’t work",
    description: "Check that you copied the whole link, or ask for a new one.",
  },
  expired: {
    title: "This invite has expired",
    description: "Ask an owner of the business to send it again.",
  },
  revoked: {
    title: "This invite was withdrawn",
    description: "Ask an owner of the business if you still need access.",
  },
  accepted: {
    title: "This invite has already been used",
    description: "If that was you, open your venue workspace.",
  },
}

function Home() {
  return (
    <Button asChild className={SECONDARY} variant="ghost">
      <Link href="/">Go to RallyHub</Link>
    </Button>
  )
}

/** `token` is null when the path is not a plausible invite token. */
function TeamInvitePage({ token }: { token: string | null }) {
  const router = useRouter()
  const client = useQueryClient()
  const session = authClient.useSession()
  const preview = useQuery({
    queryKey: ["team-invite-preview", token],
    queryFn: () => previewTeamInvite(token as string),
    enabled: token !== null,
    retry: 1,
    staleTime: 60_000,
    gcTime: 0,
  })
  const accept = useMutation({
    mutationFn: () => acceptTeamInvite(token as string),
    retry: false,
    onSuccess: async ({ venueId }) => {
      await client.invalidateQueries({ queryKey: managedVenuesKey })
      // A second id keeps the parameter in the address even for one venue.
      router.push(withVenueParam("/venue-admin", venueId, 2))
    },
    onError: (error) => {
      toast.error(getApiErrorMessage(error, "Couldn’t accept this invite."))
      return preview.refetch()
    },
  })

  async function switchAccount() {
    await authClient.signOut()
    // Nothing cached for this account may reach the next one.
    client.removeQueries({
      predicate: (query) => query.queryKey[0] !== "team-invite-preview",
    })
    client.getMutationCache().clear()
  }

  const warning = <CircleAlertIcon className="size-7" />
  const team = <UsersIcon className="size-7" />

  if (token !== null && (preview.isPending || session.isPending))
    return (
      <AuthStatusPage
        description="One moment while we check your invite."
        icon={team}
        title="Checking your invite"
      >
        {null}
      </AuthStatusPage>
    )

  if (preview.isError)
    return (
      <AuthStatusPage
        description="Check your connection and try again."
        icon={warning}
        title="We couldn’t check this invite"
      >
        <Button className={PRIMARY} onClick={() => void preview.refetch()}>
          Try again
        </Button>
        <Home />
      </AuthStatusPage>
    )

  const data = preview.data ?? { status: "INVALID" as const }
  const email = session.data?.user.email ?? null
  const view = inviteView(data, email)
  const dead = DEAD[view]

  if (dead || data.status === "INVALID")
    return (
      <AuthStatusPage
        description={(dead ?? DEAD.invalid!).description}
        icon={warning}
        title={(dead ?? DEAD.invalid!).title}
      >
        {view === "accepted" && session.data ? (
          <Button asChild className={PRIMARY}>
            <Link href="/venue-admin">Open venue workspace</Link>
          </Button>
        ) : null}
        <Home />
      </AuthStatusPage>
    )

  const role =
    data.role === "OWNER"
      ? `an owner of ${data.businessName}`
      : `staff at ${data.venueName}`
  const title = `Join ${data.venueName}`

  if (view === "sign-in") {
    const returnTo = encodeURIComponent(`/team-invite/${token}`)
    return (
      <AuthStatusPage
        description={`You’re invited to be ${role}. Sign in or create an account with ${data.email}.`}
        icon={team}
        title={title}
      >
        <Button asChild className={PRIMARY}>
          <Link href={`/sign-up?returnTo=${returnTo}`}>Create an account</Link>
        </Button>
        <Button asChild className={SECONDARY} variant="outline">
          <Link href={`/sign-in?returnTo=${returnTo}`}>Sign in</Link>
        </Button>
      </AuthStatusPage>
    )
  }

  if (view === "wrong-account")
    return (
      <AuthStatusPage
        description={`This invite is for ${data.email}, but you’re signed in as ${email}.`}
        icon={warning}
        title="Wrong account"
      >
        <Button className={PRIMARY} onClick={() => void switchAccount()}>
          Sign out and switch account
        </Button>
        <Home />
      </AuthStatusPage>
    )

  return (
    <AuthStatusPage
      description={`You’re invited to be ${role}.`}
      icon={team}
      title={title}
    >
      <Button
        className={PRIMARY}
        isLoading={accept.isPending}
        onClick={() => accept.mutate()}
      >
        Accept invite
      </Button>
      <Home />
    </AuthStatusPage>
  )
}

export { TeamInvitePage }
