import type { ReactNode } from "react"

import { cn } from "@workspace/ui/lib/utils"

/** Bordered 12px surface (design `.card`). */
function SectionCard({
  className,
  ...props
}: React.ComponentProps<"section">): React.JSX.Element {
  return (
    <section
      className={cn(
        "rounded-xl border border-border bg-card text-card-foreground shadow-[0_1px_2px_rgb(18_24_51/4%)] dark:shadow-none",
        className
      )}
      {...props}
    />
  )
}

type SectionHeaderProps = {
  title: string
  description?: ReactNode
  /** Right-aligned slot: a control or a link; wrap unbacked ones in ComingSoon. */
  actions?: ReactNode
  /** Badge or chip placed right after the title. */
  titleAddon?: ReactNode
  id?: string
}

function SectionHeader({
  title,
  description,
  actions,
  titleAddon,
  id,
}: SectionHeaderProps): React.JSX.Element {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-5 py-4">
      <div className="min-w-0">
        <div className="flex items-center gap-2">
          <h2
            className="font-heading text-[15px] leading-[1.3] font-semibold"
            id={id}
          >
            {title}
          </h2>
          {titleAddon}
        </div>
        {description ? (
          <p className="mt-0.5 text-[12.5px] text-muted-foreground">
            {description}
          </p>
        ) : null}
      </div>
      {actions}
    </div>
  )
}

function SectionBody({
  className,
  ...props
}: React.ComponentProps<"div">): React.JSX.Element {
  return <div className={cn("p-5", className)} {...props} />
}

function SectionFooter({
  className,
  ...props
}: React.ComponentProps<"div">): React.JSX.Element {
  return (
    <div
      className={cn(
        "flex flex-wrap items-center justify-between gap-3 rounded-b-xl border-t border-border bg-surface-2 px-5 py-3.5",
        className
      )}
      {...props}
    />
  )
}

export { SectionBody, SectionCard, SectionFooter, SectionHeader }
