"use client"
import { useEffect, useState } from "react"
import { holdCountdown } from "@/lib/booking/reservation-view"
function HoldCountdown({ holdExpiresAt }: { holdExpiresAt: string | null }) {
  const [now, setNow] = useState(() => new Date().getTime())
  useEffect(() => {
    const end = holdExpiresAt ? Date.parse(holdExpiresAt) : 0
    if (!Number.isFinite(end) || end <= Date.now()) return
    const interval = window.setInterval(() => {
      const current = Date.now()
      setNow(current)
      if (current >= end) window.clearInterval(interval)
    }, 1000)
    return () => window.clearInterval(interval)
  }, [holdExpiresAt])
  const countdown = holdCountdown(holdExpiresAt, now)
  return (
    <p
      className="text-sm font-semibold text-muted-foreground tabular-nums"
      role="timer"
    >
      {countdown.label}
    </p>
  )
}
export { HoldCountdown }
