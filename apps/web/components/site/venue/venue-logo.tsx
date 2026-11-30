"use client"

import { useState } from "react"

function VenueLogo({ src, name }: { src: string | null; name: string }) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null)
  if (!src || failedSrc === src) return null
  return (
    <span className="flex size-14 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-surface-soft">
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
