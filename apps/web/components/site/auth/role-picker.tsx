"use client"

import { Toggle } from "@workspace/ui/components/toggle"
import { cn } from "@workspace/ui/lib/utils"

type AuthRole = "player" | "venue"

const ROLES: {
  id: AuthRole
  title: string
  sub: string
  icon: string
}[] = [
  {
    id: "player",
    title: "Play",
    sub: "Book courts and join Open Play",
    icon: "M8 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM2 20c0-3 3-5 6-5s6 2 6 5M16 11a3 3 0 1 0 0-6M22 20c0-3-2-5-5-5",
  },
  { id: "venue", title: "List a venue", sub: "Manage courts and bookings", icon: "M3 21h18M5 21V8l7-4 7 4v13M9 21v-6h6v6" },
]

type RolePickerProps = {
  value: AuthRole
  onChange: (role: AuthRole) => void
}

function RolePicker({ value, onChange }: RolePickerProps) {
  return (
    <fieldset className="m-0 grid grid-cols-2 gap-2.5 border-0 p-0">
      <legend className="mb-2 text-sm font-semibold">I&apos;m here to</legend>
      {ROLES.map(({ id, title, sub, icon }) => {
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
              <svg aria-hidden="true" className="size-5" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" viewBox="0 0 24 24">
                <path d={icon} />
              </svg>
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
