import type { ReactNode } from "react"

/** Dashed empty state with a title, a line of help and one action (design `.empty`). */
function EmptyBlock({
  title,
  description,
  action,
}: {
  title: string
  description: string
  action: ReactNode
}): React.JSX.Element {
  return (
    <div className="flex flex-col items-center gap-1.5 rounded-xl border border-dashed border-input px-4 py-8 text-center text-[13px] text-muted-foreground">
      <b className="font-semibold text-foreground">{title}</b>
      <span>{description}</span>
      <div className="mt-2">{action}</div>
    </div>
  )
}

export { EmptyBlock }
