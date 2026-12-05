"use client"

import type { UseQueryResult } from "@tanstack/react-query"
import type { EquipmentItem, VenueEquipmentResponse } from "@workspace/shared"
import { Pencil, Trash2 } from "lucide-react"

import { Button } from "@workspace/ui/components/button"
import { Skeleton } from "@workspace/ui/components/skeleton"
import { Switch } from "@workspace/ui/components/switch"

import { TD_CLASS, TH_CLASS, TR_CLASS } from "@/components/venue-admin/ui"
import { getApiErrorMessage } from "@/lib/api/api-error"
import { formatPrice } from "@/lib/booking/money"

const COLUMNS = [
  { label: "Name", numeric: false },
  { label: "Price per booking", numeric: true },
  { label: "Stock", numeric: true },
  { label: "Active", numeric: false },
] as const
const SPAN = COLUMNS.length + 1

type EquipmentTableProps = {
  query: UseQueryResult<VenueEquipmentResponse>
  loading: boolean
  items: EquipmentItem[]
  filtered: boolean
  busyId: string | null
  onToggleActive: (item: EquipmentItem, isActive: boolean) => void
  onEdit: (item: EquipmentItem) => void
  onRemove: (item: EquipmentItem) => void
}

function MessageRow({
  children,
}: {
  children: React.ReactNode
}): React.JSX.Element {
  return (
    <tr>
      <td
        className={`${TD_CLASS} border-b-0 py-10 text-center text-muted-foreground`}
        colSpan={SPAN}
      >
        {children}
      </td>
    </tr>
  )
}

function Body({
  query,
  loading,
  items,
  filtered,
  busyId,
  onToggleActive,
  onEdit,
  onRemove,
}: EquipmentTableProps): React.JSX.Element {
  if (loading || query.isPending)
    return (
      <>
        {[0, 1, 2].map((row) => (
          <tr aria-hidden="true" key={row}>
            <td className={TD_CLASS} colSpan={SPAN}>
              <Skeleton className="h-6 w-full rounded-md" />
            </td>
          </tr>
        ))}
      </>
    )
  if (query.isError)
    return (
      <MessageRow>
        <span
          className="inline-flex flex-wrap items-center justify-center gap-3"
          role="alert"
        >
          {getApiErrorMessage(query.error, "Couldn’t load your equipment.")}
          <Button
            className="h-9 rounded-lg"
            onClick={() => void query.refetch()}
            type="button"
            variant="outline"
          >
            Try again
          </Button>
        </span>
      </MessageRow>
    )
  if (!items.length)
    return (
      <MessageRow>
        {filtered
          ? "No equipment matches your search."
          : "No equipment yet. Add paddles, balls or other gear players can rent."}
      </MessageRow>
    )
  return (
    <>
      {items.map((item) => (
        <tr className={TR_CLASS} key={item.id}>
          <td className={TD_CLASS}>
            <div className="font-medium break-words">{item.name}</div>
            {item.description ? (
              <div className="text-[12.5px] break-words text-muted-foreground">
                {item.description}
              </div>
            ) : null}
          </td>
          <td className={`${TD_CLASS} text-right tabular-nums`}>
            {formatPrice(item.price)}
          </td>
          <td className={`${TD_CLASS} text-right tabular-nums`}>
            {item.quantity.toLocaleString("en-PH")}
          </td>
          <td className={TD_CLASS}>
            <Switch
              aria-label={`${item.name} available at checkout`}
              checked={item.isActive}
              disabled={busyId === item.id}
              onCheckedChange={(checked) => onToggleActive(item, checked)}
            />
          </td>
          <td className={`${TD_CLASS} text-right`}>
            <div className="inline-flex gap-1">
              <Button
                aria-label={`Edit ${item.name}`}
                onClick={() => onEdit(item)}
                size="icon"
                type="button"
                variant="ghost"
              >
                <Pencil aria-hidden="true" className="size-4" />
              </Button>
              <Button
                aria-label={`Remove ${item.name}`}
                onClick={() => onRemove(item)}
                size="icon"
                type="button"
                variant="ghost"
              >
                <Trash2 aria-hidden="true" className="size-4" />
              </Button>
            </div>
          </td>
        </tr>
      ))}
    </>
  )
}

/** Catalog rows with the active switch and edit/remove actions. */
function EquipmentTable(props: EquipmentTableProps): React.JSX.Element {
  return (
    <table
      aria-busy={props.loading || props.query.isPending}
      className="w-full min-w-[780px] border-collapse"
    >
      <thead>
        <tr>
          {COLUMNS.map((column) => (
            <th
              className={`${TH_CLASS} ${column.numeric ? "text-right" : ""}`}
              key={column.label}
              scope="col"
            >
              {column.label}
            </th>
          ))}
          <th className={`${TH_CLASS} w-24`} scope="col">
            <span className="sr-only">Actions</span>
          </th>
        </tr>
      </thead>
      <tbody>
        <Body {...props} />
      </tbody>
    </table>
  )
}

export { EquipmentTable }
