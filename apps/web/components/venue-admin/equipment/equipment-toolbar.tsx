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

import { ComingSoon } from "@/components/venue-admin/ui"

/** Search and status filter above the equipment table; both unbacked for now. */
function EquipmentToolbar(): React.JSX.Element {
  return (
    <div className="flex flex-wrap items-center gap-3 px-5 py-4">
      <ComingSoon className="min-w-60 flex-1">
        <InputGroup className="h-[38px] rounded-lg border-border bg-card">
          <InputGroupAddon>
            <Search aria-hidden="true" />
          </InputGroupAddon>
          <InputGroupInput
            aria-label="Search equipment"
            disabled
            placeholder="Search equipment"
            type="search"
          />
        </InputGroup>
      </ComingSoon>
      <ComingSoon>
        <Select disabled>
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
      </ComingSoon>
    </div>
  )
}

export { EquipmentToolbar }
