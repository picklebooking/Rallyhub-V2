"use client"

import { useId } from "react"
import {
  Backpack,
  CircleDot,
  Footprints,
  GlassWater,
  Minus,
  Package,
  Plus,
  Shirt,
} from "lucide-react"
import { motion, useReducedMotion, type Variants } from "framer-motion"
import type { PublicEquipmentItem } from "@workspace/shared"

import {
  Alert,
  AlertDescription,
  AlertTitle,
} from "@workspace/ui/components/alert"
import { Button } from "@workspace/ui/components/button"
import { Card } from "@workspace/ui/components/card"
import { Spinner } from "@workspace/ui/components/spinner"
import { cn } from "@workspace/ui/lib/utils"

import { formatPrice } from "@/lib/booking/money"
import type {
  EquipmentCart,
  EquipmentStockStatus,
} from "@/lib/booking/equipment-cart"

type EquipmentPickerProps = {
  catalog: readonly PublicEquipmentItem[]
  cart: EquipmentCart
  onChange: (item: PublicEquipmentItem, quantity: number) => void
  disabled: boolean
  /** Item the server just rejected; highlighted so the player can fix it. */
  problemId?: string | null
  /** Stock for the selected time: steppers lock until it is known. */
  status: EquipmentStockStatus
  /** Re-runs a failed stock check. */
  onRetry: () => void
  /** A retry is in flight. */
  retrying: boolean
  className?: string
}

const EASE = [0.22, 1, 0.36, 1] as const

const listVariants: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.06, delayChildren: 0.04 } },
}

const cardVariants: Variants = {
  hidden: { opacity: 0, y: 14 },
  show: { opacity: 1, y: 0, transition: { duration: 0.4, ease: EASE } },
}

/** A generic icon picked from the item name; venues don't upload photos. */
function EquipmentIcon({ name }: { name: string }): React.JSX.Element {
  const props = { className: "size-12", strokeWidth: 1.75 }
  if (/ball/i.test(name)) return <CircleDot {...props} />
  if (/shoe|sneaker/i.test(name)) return <Footprints {...props} />
  if (/water|drink|bottle/i.test(name)) return <GlassWater {...props} />
  if (/shirt|jersey|vest|bib/i.test(name)) return <Shirt {...props} />
  if (/bag|backpack/i.test(name)) return <Backpack {...props} />
  return <Package {...props} />
}

/** "Rent equipment": one card per rentable item with a quantity stepper. */
function EquipmentPicker({
  catalog,
  cart,
  onChange,
  disabled,
  problemId,
  status,
  onRetry,
  retrying,
  className,
}: EquipmentPickerProps): React.JSX.Element {
  const reduced = useReducedMotion() ?? false
  const headingId = useId()
  const picked = Object.values(cart).reduce((sum, n) => sum + n, 0)
  const locked = disabled || status !== "ready"
  return (
    <section
      aria-labelledby={headingId}
      className={cn("grid gap-3", className)}
    >
      <div className="flex items-baseline gap-2">
        <h2 className="font-heading text-lg font-semibold" id={headingId}>
          Rent equipment
        </h2>
        <span className="text-sm text-muted-foreground">Optional</span>
      </div>
      {status === "error" ? (
        <Alert variant="destructive">
          <AlertTitle>Couldn&apos;t check equipment for this time</AlertTitle>
          <AlertDescription className="grid gap-2">
            <p>
              {picked > 0
                ? `Your ${picked === 1 ? "rental is" : `${picked} rentals are`} kept. Try again to confirm they're free before you reserve.`
                : "Try again to see what you can rent with this booking."}
            </p>
            <Button
              className="min-h-11 w-fit"
              disabled={retrying}
              onClick={onRetry}
              type="button"
              variant="outline"
            >
              {retrying ? <Spinner aria-hidden="true" /> : null}
              Try again
            </Button>
          </AlertDescription>
        </Alert>
      ) : status === "checking" && picked > 0 ? (
        <p
          aria-live="polite"
          className="flex items-center gap-2 text-xs text-muted-foreground"
        >
          <Spinner aria-hidden="true" className="size-3" />
          Checking equipment for this time…
        </p>
      ) : null}
      <motion.ul
        animate="show"
        className="grid grid-cols-[repeat(auto-fill,minmax(13rem,1fr))] gap-3"
        initial={reduced ? false : "hidden"}
        variants={listVariants}
      >
        {catalog.map((item) => (
          <motion.li
            key={item.id}
            variants={reduced ? undefined : cardVariants}
          >
            <EquipmentCard
              item={item}
              locked={locked}
              onChange={onChange}
              problem={problemId === item.id}
              quantity={cart[item.id] ?? 0}
              reduced={reduced}
            />
          </motion.li>
        ))}
      </motion.ul>
    </section>
  )
}

type EquipmentCardProps = {
  item: PublicEquipmentItem
  quantity: number
  locked: boolean
  problem: boolean
  reduced: boolean
  onChange: (item: PublicEquipmentItem, quantity: number) => void
}

function EquipmentCard({
  item,
  quantity,
  locked,
  problem,
  reduced,
  onChange,
}: EquipmentCardProps): React.JSX.Element {
  const soldOut = item.available === 0
  const selected = quantity > 0
  return (
    <Card
      className={cn(
        "h-full gap-4 border-2 border-border p-4 shadow-none ring-0 transition-colors",
        selected && "border-primary",
        problem && "border-destructive"
      )}
      size="sm"
    >
      <div
        aria-hidden="true"
        className={cn(
          "flex h-24 items-center justify-center rounded-2xl transition-colors duration-300",
          selected ? "bg-ball text-ball-foreground" : "bg-muted text-foreground"
        )}
      >
        <motion.span
          animate={{ scale: selected ? 1.12 : 1 }}
          className="flex"
          transition={
            reduced
              ? { duration: 0 }
              : { type: "spring", stiffness: 420, damping: 16 }
          }
        >
          <EquipmentIcon name={item.name} />
        </motion.span>
      </div>
      <div className="grid min-w-0 flex-1 content-start gap-1">
        <p className="font-semibold break-words">{item.name}</p>
        <p className="text-xs text-muted-foreground">
          {formatPrice(item.price)} each ·{" "}
          {soldOut ? "None left for this time" : `${item.available} left`}
        </p>
        {item.description ? (
          <p className="line-clamp-2 text-xs break-words text-muted-foreground">
            {item.description}
          </p>
        ) : null}
      </div>
      <div
        aria-label={`${item.name} quantity`}
        className="flex items-center justify-between rounded-full bg-muted p-1"
        role="group"
      >
        <Button
          aria-label={`Remove one ${item.name}`}
          className="size-11 rounded-full"
          disabled={locked || quantity === 0}
          onClick={() => onChange(item, quantity - 1)}
          size="icon"
          type="button"
          variant="outline"
        >
          <Minus aria-hidden="true" className="size-4" />
        </Button>
        <span
          aria-live="polite"
          className="min-w-8 text-center text-lg font-semibold tabular-nums"
        >
          {quantity}
        </span>
        <Button
          aria-label={`Add one ${item.name}`}
          className="size-11 rounded-full"
          disabled={locked || soldOut || quantity >= item.available}
          onClick={() => onChange(item, quantity + 1)}
          size="icon"
          type="button"
          variant="outline"
        >
          <Plus aria-hidden="true" className="size-4" />
        </Button>
      </div>
    </Card>
  )
}

export { EquipmentPicker }
