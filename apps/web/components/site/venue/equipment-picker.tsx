"use client"

import { Minus, Plus } from "lucide-react"
import type { PublicEquipmentItem } from "@workspace/shared"

import { Button } from "@workspace/ui/components/button"
import { cn } from "@workspace/ui/lib/utils"

import { formatPrice } from "@/lib/booking/money"
import type { EquipmentCart } from "@/lib/booking/equipment-cart"

type EquipmentPickerProps = {
  catalog: readonly PublicEquipmentItem[]
  cart: EquipmentCart
  onChange: (item: PublicEquipmentItem, quantity: number) => void
  disabled: boolean
  /** Item the server just rejected; highlighted so the player can fix it. */
  problemId?: string | null
  className?: string
}

/** Optional "Add equipment" step: a quantity stepper per rentable item. */
function EquipmentPicker({
  catalog,
  cart,
  onChange,
  disabled,
  problemId,
  className,
}: EquipmentPickerProps): React.JSX.Element {
  return (
    <fieldset className={cn("grid gap-2", className)}>
      <legend className="mb-2 text-sm font-semibold">
        Add equipment{" "}
        <span className="font-normal text-muted-foreground">(optional)</span>
      </legend>
      <ul className="grid gap-2">
        {catalog.map((item) => {
          const quantity = cart[item.id] ?? 0
          const soldOut = item.available === 0
          return (
            <li
              className={cn(
                "flex items-center gap-3 rounded-2xl border border-border bg-card px-3 py-2.5",
                problemId === item.id && "border-destructive"
              )}
              key={item.id}
            >
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold break-words">{item.name}</p>
                <p className="text-xs text-muted-foreground">
                  {formatPrice(item.price)} each ·{" "}
                  {soldOut
                    ? "None left for this time"
                    : `${item.available} left for this time`}
                </p>
                {item.description ? (
                  <p className="text-xs break-words text-muted-foreground">
                    {item.description}
                  </p>
                ) : null}
              </div>
              <div
                aria-label={`${item.name} quantity`}
                className="flex items-center gap-1"
                role="group"
              >
                <Button
                  aria-label={`Remove one ${item.name}`}
                  className="size-9 rounded-full"
                  disabled={disabled || quantity === 0}
                  onClick={() => onChange(item, quantity - 1)}
                  size="icon"
                  type="button"
                  variant="outline"
                >
                  <Minus aria-hidden="true" className="size-4" />
                </Button>
                <span
                  aria-live="polite"
                  className="w-6 text-center text-sm font-semibold tabular-nums"
                >
                  {quantity}
                </span>
                <Button
                  aria-label={`Add one ${item.name}`}
                  className="size-9 rounded-full"
                  disabled={disabled || soldOut || quantity >= item.available}
                  onClick={() => onChange(item, quantity + 1)}
                  size="icon"
                  type="button"
                  variant="outline"
                >
                  <Plus aria-hidden="true" className="size-4" />
                </Button>
              </div>
            </li>
          )
        })}
      </ul>
    </fieldset>
  )
}

export { EquipmentPicker }
