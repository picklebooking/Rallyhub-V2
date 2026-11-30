import { CalendarDays, Clock, Tag } from "lucide-react"

import type { PreviewModel } from "@/components/venue-admin/rates/rates-view"
import {
  IconTile,
  SectionBody,
  SectionCard,
  SectionHeader,
} from "@/components/venue-admin/ui"

function Line({
  icon,
  tone,
  title,
  detail,
}: {
  icon: React.ReactNode
  tone: "ok" | "primary" | "info" | "surface"
  title: string
  detail: string
}): React.JSX.Element {
  return (
    <div className="flex items-center gap-3">
      <IconTile className="[&_svg]:size-[15px]" tone={tone}>
        {icon}
      </IconTile>
      <div>
        <b className="font-semibold">{title}</b>
        <div className="text-[12.5px] text-muted-foreground">{detail}</div>
      </div>
    </div>
  )
}

/** What players see, from the saved hours, rates and booking window. */
function PreviewCard({ model }: { model: PreviewModel }): React.JSX.Element {
  return (
    <SectionCard aria-labelledby="pv-h">
      <SectionHeader id="pv-h" title="What players see" />
      <SectionBody className="flex flex-col gap-3.5">
        <Line
          detail={model.today.detail}
          icon={<Clock />}
          title={model.today.title}
          tone={model.today.open ? "ok" : "surface"}
        />
        <Line
          detail={model.price.detail}
          icon={<Tag />}
          title={model.price.title}
          tone="primary"
        />
        <Line
          detail={model.ahead.detail}
          icon={<CalendarDays />}
          title={model.ahead.title}
          tone="info"
        />
      </SectionBody>
    </SectionCard>
  )
}

export { PreviewCard }
