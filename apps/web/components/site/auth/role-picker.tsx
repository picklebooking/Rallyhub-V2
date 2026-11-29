"use client"

import {
  ToggleGroup,
  ToggleGroupItem,
} from "@workspace/ui/components/toggle-group"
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
  {
    id: "venue",
    title: "List a venue",
    sub: "Manage courts and bookings",
    icon: "M3 21h18M5 21V8l7-4 7 4v13M9 21v-6h6v6",
  },
]

type RolePickerProps = {
  value: AuthRole
  onChange: (role: AuthRole) => void
}

function RolePicker({ value, onChange }: RolePickerProps) {
  return (
    <div className="flex flex-col gap-2">
      <span className="text-sm font-semibold" id="role-picker-label">
        I&apos;m here to
      </span>
      <ToggleGroup
        aria-labelledby="role-picker-label"
        className="grid w-full grid-cols-2 gap-2.5"
        onValueChange={(next) => {
          // Single choice: ignore the deselect click so one role is always set.
          if (next === "player" || next === "venue") onChange(next)
        }}
        spacing={2.5}
        type="single"
        value={value}
      >
        {ROLES.map(({ id, title, sub, icon }) => {
          const on = value === id
          return (
            <ToggleGroupItem
              className={cn(
                "h-auto min-h-11 w-full flex-col items-start justify-start gap-2 rounded-3xl border-2 p-4 text-left font-sans whitespace-normal transition-colors duration-200",
                on
                  ? "border-primary bg-secondary hover:bg-secondary data-[state=on]:bg-secondary"
                  : "border-border bg-background hover:bg-muted"
              )}
              key={id}
              value={id}
            >
              <span
                className={cn(
                  "flex size-10 items-center justify-center rounded-xl",
                  on
                    ? "bg-primary text-primary-foreground"
                    : "bg-secondary text-primary"
                )}
              >
                <svg
                  aria-hidden="true"
                  className="size-5"
                  fill="none"
                  stroke="currentColor"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="2"
                  viewBox="0 0 24 24"
                >
                  <path d={icon} />
                </svg>
              </span>
              <span className="text-[15px] font-semibold">{title}</span>
              <span className="text-[13px] font-medium text-muted-foreground">
                {sub}
              </span>
            </ToggleGroupItem>
          )
        })}
      </ToggleGroup>
    </div>
  )
}

export { RolePicker }
export type { AuthRole }
