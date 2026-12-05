import { z } from "zod"
import type { EquipmentItem, SaveEquipmentRequest } from "@workspace/shared"

/** Mirrors the API limits in apps/api/src/equipment/equipment.rules.ts. */
const EQUIPMENT_NAME_MAX = 80
const EQUIPMENT_DESCRIPTION_MAX = 280
const EQUIPMENT_QUANTITY_MAX = 10_000
/** Zero or more, up to 8 integer digits and 2 decimals. */
const PRICE = /^\d{1,8}(?:\.\d{1,2})?$/
const WHOLE = /^\d{1,5}$/

const equipmentSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Enter a name")
    .max(EQUIPMENT_NAME_MAX, `Use ${EQUIPMENT_NAME_MAX} characters or fewer`),
  description: z
    .string()
    .trim()
    .max(
      EQUIPMENT_DESCRIPTION_MAX,
      `Use ${EQUIPMENT_DESCRIPTION_MAX} characters or fewer`
    ),
  price: z
    .string()
    .trim()
    .regex(PRICE, "Enter 0 or more, with up to 2 decimals"),
  quantity: z
    .string()
    .trim()
    .regex(WHOLE, "Enter a whole number of units")
    .refine(
      (value) => Number(value) <= EQUIPMENT_QUANTITY_MAX,
      `Use ${EQUIPMENT_QUANTITY_MAX.toLocaleString("en-PH")} units or fewer`
    ),
  isActive: z.boolean(),
})

type EquipmentValues = z.infer<typeof equipmentSchema>

const EMPTY_EQUIPMENT: EquipmentValues = {
  name: "",
  description: "",
  price: "",
  quantity: "",
  isActive: true,
}

function equipmentDefaults(item: EquipmentItem | null): EquipmentValues {
  if (!item) return EMPTY_EQUIPMENT
  return {
    name: item.name,
    description: item.description ?? "",
    price: item.price,
    quantity: String(item.quantity),
    isActive: item.isActive,
  }
}

/** Money stays a string end to end; never round-trip it through a float. */
function toEquipmentRequest(values: EquipmentValues): SaveEquipmentRequest {
  const [whole = "0", fraction = ""] = values.price.trim().split(".")
  return {
    name: values.name.trim().replace(/\s+/g, " "),
    description: values.description.trim() || null,
    price: `${Number(whole)}.${fraction.padEnd(2, "0")}`,
    quantity: Number(values.quantity),
    isActive: values.isActive,
  }
}

export {
  EQUIPMENT_DESCRIPTION_MAX,
  EQUIPMENT_NAME_MAX,
  equipmentDefaults,
  equipmentSchema,
  toEquipmentRequest,
}
export type { EquipmentValues }
