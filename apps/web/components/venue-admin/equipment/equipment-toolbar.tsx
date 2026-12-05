"use client"

import { Search } from "lucide-react"

import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@workspace/ui/components/input-group"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@workspace/ui/components/select"

import type { EquipmentStatusFilter } from "@/components/venue-admin/equipment/equipment-model"

type EquipmentToolbarProps = {
  search: string
  status: EquipmentStatusFilter
  onSearchChange: (value: string) => void
  onStatusChange: (value: EquipmentStatusFilter) => void
}

/** Search and status filter above the equipment table. Filters client-side. */
function EquipmentToolbar({
  search,
  status,
  onSearchChange,
  onStatusChange,
}: EquipmentToolbarProps): React.JSX.Element {
  return (
    <div className="flex flex-wrap items-center gap-3 px-5 py-4">
      <InputGroup className="h-[38px] min-w-60 flex-1 rounded-lg border-border bg-card">
        <InputGroupAddon>
          <Search aria-hidden="true" />
        </InputGroupAddon>
        <InputGroupInput
          aria-label="Search equipment"
          onChange={(event) => onSearchChange(event.target.value)}
          placeholder="Search equipment"
          type="search"
          value={search}
        />
      </InputGroup>
      <Select
        onValueChange={(value) =>
          onStatusChange(value as EquipmentStatusFilter)
        }
        value={status}
      >
        <SelectTrigger
          aria-label="Status"
          className="h-[38px] w-[150px] rounded-lg border-border bg-card"
        >
          <SelectValue placeholder="All status" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">All status</SelectItem>
          <SelectItem value="active">Active</SelectItem>
          <SelectItem value="inactive">Inactive</SelectItem>
        </SelectContent>
      </Select>
    </div>
  )
}

export { EquipmentToolbar }
