"use client"

import { useState } from "react"

import { cn } from "@workspace/ui/lib/utils"

function VenueLogo({
  src,
  name,
  className,
}: {
  src: string | null
  name: string
  className?: string
}) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null)
  if (!src || failedSrc === src) return null
  return (
    <span
      className={cn(
        "flex size-14 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-surface-soft",
        className
      )}
    >
      {/* Signed venue media may be hosted by R2 or the local upload proxy. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        alt={`${name} logo`}
        className="size-full object-contain"
        onError={() => setFailedSrc(src)}
        src={src}
      />
    </span>
  )
}

export { VenueLogo }
