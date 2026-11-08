import Link from "next/link"
import type { ComponentProps } from "react"

import { cn } from "@workspace/ui/lib/utils"

type PillTone = "primary" | "ink" | "coral" | "outline" | "white" | "ghost-on-hero"
type PillSize = "md" | "lg"

const TONES: Record<PillTone, string> = {
  primary: "bg-primary text-primary-foreground hover:bg-primary/90",
  ink: "bg-ink-band text-ink-foreground hover:bg-ink-band/90",
  coral: "bg-coral text-coral-foreground hover:bg-coral/90",
  outline: "border-2 border-ink-band bg-transparent text-foreground hover:bg-muted",
  white: "bg-hero-foreground text-ink-band hover:bg-hero-foreground/90",
  "ghost-on-hero": "border-2 border-hero-foreground/40 bg-transparent text-hero-foreground hover:bg-hero-foreground/10",
}

const SIZES: Record<PillSize, string> = {
  md: "min-h-11 px-5 py-3 text-[15px]",
  lg: "min-h-[54px] px-7 text-base",
}

type PillLinkProps = Omit<ComponentProps<typeof Link>, "href"> & {
  href: string
  tone: PillTone
  size?: PillSize
}

function PillLink({ href, tone, size = "md", className, children, ...props }: PillLinkProps) {
  return (
    <Link
      className={cn(
        "inline-flex items-center justify-center gap-2 rounded-full font-bold transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
        TONES[tone],
        SIZES[size],
        className,
      )}
      href={href}
      {...props}
    >
      {children}
    </Link>
  )
}

export { PillLink }
export type { PillLinkProps }
