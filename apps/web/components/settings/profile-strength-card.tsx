import { CircleCheckBig, Clock } from "lucide-react"

import type { StrengthItem } from "@/components/settings/settings-model"
import {
  ComingSoon,
  ProgressBar,
  SectionBody,
  SectionCard,
  SectionHeader,
} from "@/components/venue-admin/ui"

type ProfileStrengthCardProps = {
  items: StrengthItem[]
  done: number
  total: number
}

function ProfileStrengthCard({
  items,
  done,
  total,
}: ProfileStrengthCardProps): React.JSX.Element {
  return (
    <SectionCard aria-labelledby="sc-h">
      <SectionHeader
        description={`${done} of ${total} done`}
        id="sc-h"
        title="Profile strength"
      />
      <SectionBody className="flex flex-col gap-3">
        <ProgressBar
          label="Profile strength"
          tone="ok"
          value={total ? (done / total) * 100 : 0}
        />
        <ul className="flex flex-col gap-3">
          {items.map((item) => (
            <li
              className="flex items-center gap-2.5 text-[13px]"
              key={item.key}
            >
              {item.done ? (
                <CircleCheckBig aria-hidden="true" className="size-[15px] shrink-0 text-ok" />
              ) : (
                <Clock aria-hidden="true" className="size-[15px] shrink-0 text-muted-foreground" />
              )}
              {item.done === null ? (
                <ComingSoon>
                  <span className="text-muted-foreground">{item.label}</span>
                </ComingSoon>
              ) : (
                <span className={item.done ? undefined : "text-muted-foreground"}>
                  {item.label}
                </span>
              )}
              <span className="sr-only">
                {item.done ? "Done" : "Not done"}
              </span>
            </li>
          ))}
        </ul>
      </SectionBody>
    </SectionCard>
  )
}

export { ProfileStrengthCard }
