"use client"

import { useEffect } from "react"
import { Controller, useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { isAxiosError } from "axios"
import type { EquipmentItem, SaveEquipmentRequest } from "@workspace/shared"

import { Button } from "@workspace/ui/components/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@workspace/ui/components/dialog"
import { Input } from "@workspace/ui/components/input"
import { Textarea } from "@workspace/ui/components/textarea"
import { cn } from "@workspace/ui/lib/utils"

import { FormField, ToggleRow } from "@/components/venue-admin/ui"
import {
  DIALOG_BTN,
  DIALOG_BTN_DANGER,
  DIALOG_BTN_OUTLINE,
  DIALOG_CONTENT,
  DIALOG_FIELD,
  DIALOG_FOOTER,
} from "@/components/venue-admin/ui/dialog-styles"
import { getApiErrorMessage } from "@/lib/api/api-error"
import {
  EQUIPMENT_DESCRIPTION_MAX,
  EQUIPMENT_NAME_MAX,
  equipmentDefaults,
  equipmentSchema,
  toEquipmentRequest,
  type EquipmentValues,
} from "@/lib/validations/equipment"

const DESCRIPTION = "text-[13px] leading-relaxed"
const DANGER = cn(DIALOG_BTN_DANGER, "hover:border-transparent")

type EquipmentFormDialogProps = {
  /** null = closed; "new" = add; an item = edit. */
  target: EquipmentItem | "new" | null
  pending: boolean
  onSave: (input: SaveEquipmentRequest) => Promise<unknown>
  onClose: () => void
}

function isNameTaken(error: unknown): boolean {
  return (
    isAxiosError<{ code?: string }>(error) &&
    error.response?.data?.code === "EQUIPMENT_NAME_TAKEN"
  )
}

function EquipmentFormDialog({
  target,
  pending,
  onSave,
  onClose,
}: EquipmentFormDialogProps): React.JSX.Element {
  const item = target === "new" ? null : target
  const {
    register,
    handleSubmit,
    reset,
    control,
    setError,
    formState: { errors, isDirty },
  } = useForm<EquipmentValues>({
    resolver: zodResolver(equipmentSchema),
    defaultValues: equipmentDefaults(null),
  })
  useEffect(() => {
    if (target !== null) reset(equipmentDefaults(item))
  }, [target, item, reset])

  async function submit(values: EquipmentValues): Promise<void> {
    try {
      await onSave(toEquipmentRequest(values))
      onClose()
    } catch (error: unknown) {
      if (isNameTaken(error))
        setError("name", {
          message: "You already list equipment with this name",
        })
      else setError("root", { message: getApiErrorMessage(error) })
    }
  }

  return (
    <Dialog onOpenChange={(open) => !open && onClose()} open={target !== null}>
      <DialogContent className={DIALOG_CONTENT}>
        <form
          className="flex flex-col gap-6"
          noValidate
          onSubmit={handleSubmit(submit)}
        >
          <DialogHeader>
            <DialogTitle>
              {item ? "Edit equipment" : "Add equipment"}
            </DialogTitle>
            <DialogDescription className={DESCRIPTION}>
              Players can add active items to a booking at checkout. The price
              is charged once per unit per booking.
            </DialogDescription>
          </DialogHeader>
          <FormField
            error={errors.name?.message}
            htmlFor="equipment-name"
            label="Name"
          >
            <Input
              aria-invalid={!!errors.name}
              className={cn(DIALOG_FIELD, "h-[38px]")}
              id="equipment-name"
              maxLength={EQUIPMENT_NAME_MAX}
              placeholder="Pro paddle"
              {...register("name")}
            />
          </FormField>
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField
              error={errors.price?.message}
              hint="In pesos. Use 0 for free items."
              htmlFor="equipment-price"
              label="Price per booking"
            >
              <Input
                aria-invalid={!!errors.price}
                className={cn(DIALOG_FIELD, "h-[38px] tabular-nums")}
                id="equipment-price"
                inputMode="decimal"
                placeholder="150"
                {...register("price")}
              />
            </FormField>
            <FormField
              error={errors.quantity?.message}
              hint="Units you own in total."
              htmlFor="equipment-quantity"
              label="Stock"
            >
              <Input
                aria-invalid={!!errors.quantity}
                className={cn(DIALOG_FIELD, "h-[38px] tabular-nums")}
                id="equipment-quantity"
                inputMode="numeric"
                placeholder="10"
                {...register("quantity")}
              />
            </FormField>
          </div>
          <FormField
            error={errors.description?.message}
            hint="Optional. Shown to players at checkout."
            htmlFor="equipment-description"
            label="Description"
          >
            <Textarea
              className={cn(DIALOG_FIELD, "min-h-20")}
              id="equipment-description"
              maxLength={EQUIPMENT_DESCRIPTION_MAX}
              {...register("description")}
            />
          </FormField>
          <Controller
            control={control}
            name="isActive"
            render={({ field }) => (
              <ToggleRow
                checked={field.value}
                className="py-0"
                description="Inactive items stay listed here but are hidden at checkout."
                onCheckedChange={field.onChange}
                title="Available at checkout"
              />
            )}
          />
          {errors.root?.message ? (
            <p className="text-xs text-bad" role="alert">
              {errors.root.message}
            </p>
          ) : null}
          <DialogFooter className={DIALOG_FOOTER}>
            <Button
              className={DIALOG_BTN_OUTLINE}
              onClick={onClose}
              type="button"
              variant="outline"
            >
              Cancel
            </Button>
            <Button
              className={DIALOG_BTN}
              disabled={!!item && !isDirty}
              isLoading={pending}
              type="submit"
            >
              {item ? "Save changes" : "Add equipment"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

type RemoveEquipmentDialogProps = {
  item: EquipmentItem | null
  pending: boolean
  onConfirm: (equipmentId: string) => void
  onClose: () => void
}

function RemoveEquipmentDialog({
  item,
  pending,
  onConfirm,
  onClose,
}: RemoveEquipmentDialogProps): React.JSX.Element {
  return (
    <Dialog onOpenChange={(open) => !open && onClose()} open={item !== null}>
      <DialogContent className={DIALOG_CONTENT}>
        <DialogHeader>
          <DialogTitle className="break-words">
            Remove {item?.name}?
          </DialogTitle>
          <DialogDescription className={DESCRIPTION}>
            Players won&apos;t see it at checkout anymore. If it has been rented
            before, past bookings keep showing it. To hide it for a while,
            switch it off instead.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter className={DIALOG_FOOTER}>
          <Button
            className={DIALOG_BTN_OUTLINE}
            onClick={onClose}
            type="button"
            variant="outline"
          >
            Keep it
          </Button>
          <Button
            className={DANGER}
            isLoading={pending}
            onClick={() => item && onConfirm(item.id)}
            type="button"
          >
            {pending ? "Removing…" : "Remove equipment"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

export { EquipmentFormDialog, RemoveEquipmentDialog }
