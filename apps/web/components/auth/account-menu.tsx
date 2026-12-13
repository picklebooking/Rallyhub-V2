"use client"

import {
  Building2Icon,
  CalendarDaysIcon,
  LogOutIcon,
  SettingsIcon,
  ShieldCheckIcon,
} from "lucide-react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useQueryClient } from "@tanstack/react-query"

import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from "@workspace/ui/components/avatar"
import { Button } from "@workspace/ui/components/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@workspace/ui/components/dropdown-menu"

import { cn } from "@workspace/ui/lib/utils"

import { usePlatformAccess } from "@/hooks/platform/use-platform-access"
import { authClient } from "@/lib/auth/auth-client"
import { useManagedVenues } from "@/hooks/venue-admin/use-venue-admin"

type AccountMenuProps = {
  contentClassName?: string
  email: string
  imageUrl?: string | null
  name: string
  settingsHref?: string
}

function AccountMenu({
  contentClassName,
  email,
  imageUrl,
  name,
  settingsHref = "/settings",
}: AccountMenuProps) {
  const router = useRouter()
  const queryClient = useQueryClient()
  const managed = useManagedVenues()
  const platform = usePlatformAccess(email)
  const initials = name
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase()

  async function signOut() {
    await authClient.signOut()
    queryClient.clear()
    router.replace("/")
    router.refresh()
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          aria-label="Open account menu"
          className="rounded-full p-0"
          size="icon"
          variant="ghost"
        >
          <Avatar size="sm">
            <AvatarImage alt="" src={imageUrl ?? undefined} />
            <AvatarFallback>{initials}</AvatarFallback>
          </Avatar>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className={cn("w-64", contentClassName)}>
        <DropdownMenuLabel>
          <p className="truncate font-medium text-foreground">{name}</p>
          <p className="truncate font-normal text-muted-foreground">{email}</p>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild>
          <Link href="/bookings">
            <CalendarDaysIcon />
            My bookings
          </Link>
        </DropdownMenuItem>
        {managed.data?.venues.length ? (
          <DropdownMenuItem asChild>
            <Link href="/venue-admin">
              <Building2Icon />
              Venue workspace
            </Link>
          </DropdownMenuItem>
        ) : null}
        {platform.isSuccess && platform.data.isPlatformAdmin ? (
          <DropdownMenuItem asChild>
            <Link href="/platform">
              <ShieldCheckIcon />
              Platform admin
            </Link>
          </DropdownMenuItem>
        ) : null}
        {managed.data?.venues.length ? (
          <DropdownMenuItem asChild>
            <Link href={settingsHref}>
              <SettingsIcon />
              Settings
            </Link>
          </DropdownMenuItem>
        ) : null}
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={() => void signOut()}>
          <LogOutIcon />
          Sign out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

export { AccountMenu }
