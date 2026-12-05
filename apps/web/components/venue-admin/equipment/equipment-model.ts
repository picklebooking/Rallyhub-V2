import type { EquipmentItem } from "@workspace/shared"

type EquipmentStatusFilter = "all" | "active" | "inactive"

/** Case-insensitive name/description search plus the active filter, in catalog order. */
function filterEquipment(
  items: readonly EquipmentItem[],
  search: string,
  status: EquipmentStatusFilter
): EquipmentItem[] {
  const needle = search.trim().toLocaleLowerCase("en-PH")
  return items.filter((item) => {
    if (status === "active" && !item.isActive) return false
    if (status === "inactive" && item.isActive) return false
    if (!needle) return true
    return (
      item.name.toLocaleLowerCase("en-PH").includes(needle) ||
      (item.description?.toLocaleLowerCase("en-PH").includes(needle) ?? false)
    )
  })
}

export { filterEquipment }
export type { EquipmentStatusFilter }
