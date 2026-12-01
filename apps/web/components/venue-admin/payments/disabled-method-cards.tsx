import { Building2, Plus, QrCode, Upload } from "lucide-react"

import { Button } from "@workspace/ui/components/button"

import { BTN_OUTLINE, BTN_SM_OUTLINE } from "@/components/venue-admin/payments/button-styles"
import { DisabledToggle } from "@/components/venue-admin/payments/disabled-toggle"
import { MethodFields } from "@/components/venue-admin/payments/method-fields"
import { MethodHeader } from "@/components/venue-admin/payments/method-header"
import { ComingSoon, SectionBody, SectionCard } from "@/components/venue-admin/ui"

/** Maya card: the API supports one QR per venue, so the whole card is a disabled preview. */
function MayaCard(): React.JSX.Element {
  return (
    <SectionCard aria-labelledby="my-h">
      <MethodHeader
        actions={<DisabledToggle label="Maya enabled" />}
        description="Add a second QR for players who prefer it."
        icon={<QrCode />}
        id="my-h"
        title="Maya"
      />
      <SectionBody className="flex flex-wrap items-start gap-6">
        <div className="flex w-[180px] flex-col gap-2.5">
          <div className="grid size-[180px] place-items-center rounded-xl border border-border bg-surface-2">
            <QrCode aria-hidden="true" className="size-[120px] text-muted-foreground" />
          </div>
          <ComingSoon block className="[&>*]:w-full">
            <Button
              aria-disabled="true"
              className={BTN_SM_OUTLINE}
              disabled
              type="button"
              variant="outline"
            >
              <Upload className="size-[15px]" />
              Replace QR
            </Button>
          </ComingSoon>
        </div>
        <MethodFields prefix="maya" />
      </SectionBody>
    </SectionCard>
  )
}

function BankTransferCard(): React.JSX.Element {
  return (
    <SectionCard aria-labelledby="bk-h">
      <MethodHeader
        actions={<DisabledToggle label="Bank transfer enabled" />}
        description="Off, because no bank details have been added."
        icon={<Building2 />}
        id="bk-h"
        title="Bank transfer"
        tone="ok"
      />
      <SectionBody>
        <ComingSoon>
          <Button
            aria-disabled="true"
            className={BTN_OUTLINE}
            disabled
            type="button"
            variant="outline"
          >
            <Plus className="size-[18px]" />
            Add bank details
          </Button>
        </ComingSoon>
      </SectionBody>
    </SectionCard>
  )
}

export { BankTransferCard, MayaCard }
