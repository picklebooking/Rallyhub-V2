"use client"

import { useState } from "react"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@workspace/ui/lib/utils"

const avatarVariants = cva(
  "grid shrink-0 place-items-center rounded-full font-semibold",
  {
    variants: {
      size: { default: "size-8 text-xs", lg: "size-[42px] text-sm" },
      tone: {
        primary: "bg-primary-soft text-primary-soft-foreground",
        ok: "bg-ok-soft text-ok",
        warn: "bg-warn-soft text-warn",
        info: "bg-info-soft text-info",
        bad: "bg-bad-soft text-bad",
      },
    },
    defaultVariants: { size: "default", tone: "primary" },
  }
)

const TONES = ["primary", "ok", "warn", "info", "bad"] as const

/** Stable tone per name so the same person always gets the same colour. */
function toneForName(name: string): (typeof TONES)[number] {
  let hash = 0
  for (const char of name) hash = (hash * 31 + char.charCodeAt(0)) >>> 0
  return TONES[hash % TONES.length] ?? "primary"
}

function initialsOf(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  const first = parts[0]?.[0] ?? ""
  const last = parts.length > 1 ? (parts[parts.length - 1]?.[0] ?? "") : ""
  return (first + last).toUpperCase()
}

type AvatarInitialsProps = VariantProps<typeof avatarVariants> & {
  name: string
  /** Profile photo (e.g. from Google). Falls back to initials when missing or broken. */
  imageUrl?: string | null
  className?: string
}

/** Initials in a tinted circle (design `.av`). Decorative: pair with visible text. */
function AvatarInitials({
  name,
  size,
  tone,
  imageUrl,
  className,
}: AvatarInitialsProps): React.JSX.Element {
  const [failedUrl, setFailedUrl] = useState<string | null>(null)
  const showImage = !!imageUrl && failedUrl !== imageUrl
  return (
    <span
      aria-hidden="true"
      className={cn(
        avatarVariants({ size, tone: tone ?? toneForName(name) }),
        className
      )}
    >
      {showImage ? (
        // eslint-disable-next-line @next/next/no-img-element -- remote avatar of unknown host
        <img
          alt=""
          className="size-full rounded-full object-cover"
          onError={() => setFailedUrl(imageUrl)}
          referrerPolicy="no-referrer"
          src={imageUrl}
        />
      ) : (
        initialsOf(name)
      )}
    </span>
  )
}

export { AvatarInitials, initialsOf, toneForName }
