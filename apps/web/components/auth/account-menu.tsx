"use client"

import { RiCalendarEventLine, RiLogoutBoxRLine } from "@remixicon/react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useQueryClient } from "@tanstack/react-query"

import { Avatar, AvatarFallback, AvatarImage } from "@workspace/ui/components/avatar"
import { Button } from "@workspace/ui/components/button"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@workspace/ui/components/dropdown-menu"

import { cn } from "@workspace/ui/lib/utils"

import { authClient } from "@/lib/auth/auth-client"

type AccountMenuProps = { contentClassName?: string; email: string; imageUrl?: string | null; name: string }

function AccountMenu({ contentClassName, email, imageUrl, name }: AccountMenuProps) {
  const router = useRouter()
  const queryClient = useQueryClient()
  const initials = name.split(" ").map((part) => part[0]).join("").slice(0, 2).toUpperCase()

  async function signOut() {
    await authClient.signOut()
    queryClient.clear()
    router.replace("/")
    router.refresh()
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button aria-label="Open account menu" className="rounded-full p-0" size="icon" variant="ghost">
          <Avatar size="sm"><AvatarImage alt="" src={imageUrl ?? undefined} /><AvatarFallback>{initials}</AvatarFallback></Avatar>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className={cn("w-64", contentClassName)}>
        <DropdownMenuLabel><p className="truncate font-medium text-foreground">{name}</p><p className="truncate font-normal text-muted-foreground">{email}</p></DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild><Link href="/bookings"><RiCalendarEventLine />My bookings</Link></DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={() => void signOut()}><RiLogoutBoxRLine />Sign out</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

export { AccountMenu }
