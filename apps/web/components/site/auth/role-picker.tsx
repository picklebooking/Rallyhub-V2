"use client"

import { RiBuilding2Line, RiGroupLine } from "@remixicon/react"
import type { ComponentType } from "react"

import { Toggle } from "@workspace/ui/components/toggle"
import { cn } from "@workspace/ui/lib/utils"

type AuthRole = "player" | "venue"

const ROLES: {
  id: AuthRole
  title: string
  sub: string
  Icon: ComponentType<{ className?: string }>
}[] = [
  { id: "player", title: "Play", sub: "Book courts and join Open Play", Icon: RiGroupLine },
  { id: "venue", title: "List a venue", sub: "Manage courts and bookings", Icon: RiBuilding2Line },
]

type RolePickerProps = {
  value: AuthRole
  onChange: (role: AuthRole) => void
}

function RolePicker({ value, onChange }: RolePickerProps) {
  return (
    <fieldset className="m-0 grid grid-cols-2 gap-2.5 border-0 p-0">
      <legend className="mb-2 text-sm font-semibold">I&apos;m here to</legend>
      {ROLES.map(({ id, title, sub, Icon }) => {
        const on = value === id
        return (
          <Toggle
            className={cn(
              "h-auto min-h-11 flex-col items-start justify-start gap-2 rounded-[18px] border-2 p-4 text-left font-sans whitespace-normal",
              on
                ? "border-primary bg-secondary aria-pressed:bg-secondary hover:bg-secondary"
                : "border-border bg-background hover:bg-muted",
            )}
            key={id}
            onPressedChange={(pressed) => {
              if (pressed) onChange(id)
            }}
            pressed={on}
          >
            <span
              className={cn(
                "flex size-10 items-center justify-center rounded-xl",
                on ? "bg-primary text-primary-foreground" : "bg-secondary text-primary",
              )}
            >
              <Icon className="size-5" />
            </span>
            <span className="text-[15px] font-bold">{title}</span>
            <span className="text-muted-foreground text-[13px] font-medium">{sub}</span>
          </Toggle>
        )
      })}
    </fieldset>
  )
}

export { RolePicker }
export type { AuthRole }
