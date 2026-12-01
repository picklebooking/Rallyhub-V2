import { Plus } from "lucide-react"

import { Button } from "@workspace/ui/components/button"

import {
  ComingSoon,
  SectionHeader,
  TableCard,
  TD_CLASS,
  TH_CLASS,
} from "@/components/venue-admin/ui"

const COLUMNS = [
  { label: "Code", numeric: false },
  { label: "Status", numeric: false },
  { label: "Category", numeric: false },
  { label: "Uses", numeric: true },
] as const

/** Discount codes table. Rows (with status switch and edit action) arrive with the backend. */
function DiscountCodesCard(): React.JSX.Element {
  return (
    <TableCard
      header={
        <SectionHeader
          actions={
            <ComingSoon>
              <Button
                aria-disabled="true"
                className="h-9 gap-2 rounded-lg px-3.5 text-[13px] font-medium"
                disabled
                type="button"
              >
                <Plus className="size-4" />
                Add code
              </Button>
            </ComingSoon>
          }
          description="Codes apply the pricing of their category."
          title="Discount codes"
        />
      }
      label="Discount codes"
    >
      <table className="w-full min-w-[640px] border-collapse">
        <thead>
          <tr>
            {COLUMNS.map((column) => (
              <th
                className={`${TH_CLASS} ${column.numeric ? "text-right" : ""}`}
                key={column.label}
              >
                {column.label}
              </th>
            ))}
            <th className={`${TH_CLASS} w-20`}>
              <span className="sr-only">Actions</span>
            </th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td
              className={`${TD_CLASS} border-b-0 py-10 text-center text-muted-foreground`}
              colSpan={COLUMNS.length + 1}
            >
              No discount codes yet. Codes you add show here with their use count.
            </td>
          </tr>
        </tbody>
      </table>
    </TableCard>
  )
}

export { DiscountCodesCard }
