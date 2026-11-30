import type { ReactNode } from "react"

import { cn } from "@workspace/ui/lib/utils"

type FormFieldProps = {
  label: string
  htmlFor: string
  hint?: ReactNode
  error?: string
  addon?: ReactNode
  children: ReactNode
  className?: string
}

/** Label above a control with a hint and error line (design `.fld`). */
function FormField({
  label,
  htmlFor,
  hint,
  error,
  addon,
  children,
  className,
}: FormFieldProps): React.JSX.Element {
  return (
    <div
      className={cn("flex min-w-0 flex-col gap-1.5 text-[13px] font-medium", className)}
    >
      <div className="flex items-center gap-2">
        <label htmlFor={htmlFor}>{label}</label>
        {addon}
      </div>
      {children}
      {error ? (
        <p className="text-xs font-normal text-bad" role="alert">
          {error}
        </p>
      ) : hint ? (
        <p className="text-xs font-normal text-muted-foreground">{hint}</p>
      ) : null}
    </div>
  )
}

export { FormField }
