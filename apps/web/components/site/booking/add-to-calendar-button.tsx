"use client"

import { buildIcs, type IcsEvent } from "@/lib/booking/ics"

import { cn } from "@workspace/ui/lib/utils"

type Props = { events: IcsEvent[]; fileName: string; className?: string }

function AddToCalendarButton({ events, fileName, className }: Props) {
  function download() {
    const ics = buildIcs({ events, uidSeed: `${fileName}-${events[0]?.date ?? ""}`, now: new Date() })
    const url = URL.createObjectURL(new Blob([ics], { type: "text/calendar;charset=utf-8" }))
    const a = document.createElement("a")
    a.href = url
    a.download = `${fileName}.ics`
    document.body.appendChild(a)
    a.click()
    a.remove()
    URL.revokeObjectURL(url)
  }

  return (
    <button
      className={cn(
        "bg-hero-foreground text-ink-band hover:bg-hero-foreground/90 inline-flex min-h-12 items-center justify-center rounded-full px-4 text-sm font-bold transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50 md:min-h-11 md:px-4",
        className
      )}
      onClick={download}
      type="button"
    >
      Add to calendar
    </button>
  )
}

export { AddToCalendarButton }
