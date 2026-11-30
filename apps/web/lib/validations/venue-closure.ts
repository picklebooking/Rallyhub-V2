import { z } from "zod"
import type {
  SaveVenueClosureRequest,
  VenueClosure,
  VenueClosureReason,
} from "@workspace/shared"

const REASONS = [
  "MAINTENANCE",
  "WEATHER",
  "PRIVATE_EVENT",
  "HOLIDAY",
  "OTHER",
] as const satisfies readonly VenueClosureReason[]

const REASON_LABEL: Record<VenueClosureReason, string> = {
  MAINTENANCE: "Maintenance",
  WEATHER: "Weather",
  PRIVATE_EVENT: "Private event",
  HOLIDAY: "Holiday",
  OTHER: "Other",
}

/** Half-hour steps, 00:00 to 24:00 (the API only accepts :00 and :30). */
const TIME_OPTIONS: string[] = Array.from({ length: 49 }, (_, i) => {
  const hours = String(Math.floor(i / 2)).padStart(2, "0")
  return `${hours}:${i % 2 === 0 ? "00" : "30"}`
})

function toMinutes(time: string): number {
  const [hours, minutes] = time.split(":").map(Number)
  return (hours ?? 0) * 60 + (minutes ?? 0)
}

const closureSchema = z
  .object({
    scope: z.enum(["VENUE", "COURTS"]),
    courtIds: z.array(z.string()),
    reason: z.enum(REASONS),
    note: z.string().max(500, "Keep the note under 500 characters."),
    localDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Choose a date."),
    allDay: z.boolean(),
    startTime: z.string(),
    endTime: z.string(),
  })
  .superRefine((value, ctx) => {
    if (value.scope === "COURTS" && value.courtIds.length === 0) {
      ctx.addIssue({
        code: "custom",
        path: ["courtIds"],
        message: "Choose at least one court.",
      })
    }
    if (
      !value.allDay &&
      toMinutes(value.endTime) <= toMinutes(value.startTime)
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["endTime"],
        message: "Choose an end time after the start time.",
      })
    }
  })

type ClosureFormValues = z.infer<typeof closureSchema>

function closureDefaults(
  date: string,
  closure?: VenueClosure,
  timezone?: string
): ClosureFormValues {
  if (!closure) {
    return {
      scope: "COURTS",
      courtIds: [],
      reason: "MAINTENANCE",
      note: "",
      localDate: date,
      allDay: true,
      startTime: "08:00",
      endTime: "12:00",
    }
  }
  const clock = (iso: string): string =>
    new Intl.DateTimeFormat("en-GB", {
      timeZone: timezone,
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    }).format(new Date(iso))
  return {
    scope: closure.scope,
    courtIds: closure.courtIds,
    reason: closure.reason,
    note: closure.note ?? "",
    localDate: closure.localDate,
    allDay: closure.allDay,
    startTime: closure.allDay ? "08:00" : clock(closure.startsAt),
    endTime: closure.allDay
      ? "12:00"
      : clock(closure.endsAt) === "00:00"
        ? "24:00"
        : clock(closure.endsAt),
  }
}

function toClosureRequest(values: ClosureFormValues): SaveVenueClosureRequest {
  const note = values.note.trim()
  return {
    scope: values.scope,
    courtIds: values.scope === "VENUE" ? [] : values.courtIds,
    reason: values.reason,
    note: note === "" ? null : note,
    localDate: values.localDate,
    allDay: values.allDay,
    startTime: values.allDay ? null : values.startTime,
    endTime: values.allDay ? null : values.endTime,
  }
}

export {
  REASON_LABEL,
  REASONS,
  TIME_OPTIONS,
  closureDefaults,
  closureSchema,
  toClosureRequest,
}
export type { ClosureFormValues }
