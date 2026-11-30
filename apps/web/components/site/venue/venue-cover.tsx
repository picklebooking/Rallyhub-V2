"use client"
import { useState } from "react"
import Image from "next/image"
import { cn } from "@workspace/ui/lib/utils"
import { CourtArt } from "@/components/site/shell/court-art"
function VenueCover({
  src,
  name,
  className,
  variant = "venue",
}: {
  src: string | null
  name: string
  className: string
  variant?: "grid" | "venue"
}) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null)
  if (
    !src ||
    failedSrc === src ||
    !/^(https?:\/\/|\/api\/backend\/)/i.test(src)
  )
    return <CourtArt className={className} tone={1} variant={variant} />
  return (
    <div className={cn("relative overflow-hidden", className)}>
      <Image
        alt={name}
        className="object-cover"
        fill
        onError={() => setFailedSrc(src)}
        sizes="(max-width: 768px) 100vw, 80vw"
        src={src}
        unoptimized
      />
    </div>
  )
}
export { VenueCover }
