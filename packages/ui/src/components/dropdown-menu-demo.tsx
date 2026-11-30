"use client"

import * as React from "react"
import {
  EllipsisVerticalIcon,
  Share2Icon,
  StarIcon,
  Trash2Icon,
} from "lucide-react"

import { Button } from "@workspace/ui/components/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@workspace/ui/components/dropdown-menu"

function DropdownMenuDemo() {
  const [starred, setStarred] = React.useState(false)

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline">
          <EllipsisVerticalIcon className="size-4" />
          Open menu
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuLabel>Project actions</DropdownMenuLabel>
        <DropdownMenuItem onClick={() => navigator.clipboard.writeText("nxn-01")}>
          Copy project ID
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => setStarred((value) => !value)}>
          <StarIcon className="size-4" />
          {starred ? "Remove star" : "Add star"}
        </DropdownMenuItem>
        <DropdownMenuItem>
          <Share2Icon className="size-4" />
          Share workspace
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem variant="destructive">
          <Trash2Icon className="size-4" />
          Archive project
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

export { DropdownMenuDemo }
