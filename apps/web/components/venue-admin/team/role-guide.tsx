import { MapPin, Shield } from "lucide-react"

import {
  Banner,
  SectionBody,
  SectionCard,
  SectionHeader,
  StatusChip,
} from "@/components/venue-admin/ui"

const LIST_CLASS =
  "mt-2.5 flex list-disc flex-col gap-1 pl-[18px] text-[12.5px] text-muted-foreground"

/** Static summary of roles. Only claims enforced by the team API are listed. */
function RoleGuide(): React.JSX.Element {
  return (
    <SectionCard aria-labelledby="role-h">
      <SectionHeader id="role-h" title="What each role can do" />
      <SectionBody className="flex flex-col gap-4">
        <div>
          <StatusChip noDot tone="primary">
            <Shield aria-hidden="true" className="size-[15px]" />
            Owner
          </StatusChip>
          <ul className={LIST_CLASS}>
            <li>Manage every venue in the business</li>
            <li>Invite people, change roles and remove staff</li>
            <li>Pause or close a venue</li>
          </ul>
        </div>
        <div className="border-t border-border pt-4">
          <StatusChip noDot>Staff</StatusChip>
          <ul className={LIST_CLASS}>
            <li>Manage the venue they were invited to</li>
          </ul>
        </div>
        <Banner
          icon={<MapPin aria-hidden="true" className="size-[15px]" />}
          description="To hand over the business, make someone an owner, then step down."
        />
      </SectionBody>
    </SectionCard>
  )
}

export { RoleGuide }
