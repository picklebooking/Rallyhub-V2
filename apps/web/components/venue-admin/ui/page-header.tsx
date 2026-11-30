import type { ReactNode } from "react"

type PageHeaderProps = {
  eyebrow?: ReactNode
  title: string
  description?: ReactNode
  actions?: ReactNode
}

/** Eyebrow, Poppins title, muted description, and an actions slot. */
function PageHeader({
  eyebrow,
  title,
  description,
  actions,
}: PageHeaderProps): React.JSX.Element {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        {eyebrow ? (
          <div className="mb-1 text-[13px] font-medium text-muted-foreground">
            {eyebrow}
          </div>
        ) : null}
        <h1 className="font-heading text-[30px] leading-[1.15] font-semibold tracking-[-0.01em]">
          {title}
        </h1>
        {description ? (
          <p className="mt-1.5 text-muted-foreground">{description}</p>
        ) : null}
      </div>
      {actions ? (
        <div className="flex flex-wrap items-center gap-2">{actions}</div>
      ) : null}
    </div>
  )
}

export { PageHeader }
