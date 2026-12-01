import type { ReactNode } from "react"

import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@workspace/ui/components/empty"

type PayoutsEmptyProps = {
  title: string
  description: string
  /** Optional action under the copy; wrap unbacked ones in ComingSoon. */
  action?: ReactNode
}

/** Centered empty state inside a payouts card (design `.empty`). */
function PayoutsEmpty({
  title,
  description,
  action,
}: PayoutsEmptyProps): React.JSX.Element {
  return (
    <Empty className="gap-3 rounded-none border-0 px-4 py-8">
      <EmptyHeader className="gap-1">
        <EmptyTitle className="text-[15px] font-semibold tracking-normal">
          {title}
        </EmptyTitle>
        <EmptyDescription className="text-[13px]">{description}</EmptyDescription>
      </EmptyHeader>
      {action ? <EmptyContent>{action}</EmptyContent> : null}
    </Empty>
  )
}

export { PayoutsEmpty }
