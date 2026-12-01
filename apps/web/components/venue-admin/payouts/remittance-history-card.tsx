"use client"

import {
  SectionHeader,
  SegmentedControl,
  TableCard,
  TD_CLASS,
  TH_CLASS,
} from "@/components/venue-admin/ui"

const FILTERS = [
  { value: "submitted", label: "Submitted", disabled: true },
  { value: "confirmed", label: "Confirmed", disabled: true },
  { value: "all", label: "All" },
] as const

const COLUMNS = ["Period", "Amount paid", "Hours", "Reference", "Status"] as const
const NUMERIC = new Set<string>(["Amount paid", "Hours"])

/** Past fee remittances. No remittance backend yet, so the table is always empty. */
function RemittanceHistoryCard(): React.JSX.Element {
  return (
    <TableCard
      header={
        <SectionHeader
          actions={
            <SegmentedControl
              label="Remittance status"
              onChange={() => undefined}
              options={FILTERS}
              value="all"
            />
          }
          description="Past submissions and their status."
          title="Remittance history"
        />
      }
      label="Remittance history"
    >
      <table className="w-full min-w-[620px] border-collapse">
        <thead>
          <tr>
            {COLUMNS.map((column) => (
              <th
                className={`${TH_CLASS} ${NUMERIC.has(column) ? "text-right" : ""}`}
                key={column}
              >
                {column}
              </th>
            ))}
            <th className={TH_CLASS}>
              <span className="sr-only">Actions</span>
            </th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td
              className={`${TD_CLASS} border-b-0 py-10 text-center text-[13px] text-muted-foreground`}
              colSpan={COLUMNS.length + 1}
            >
              No remittances yet. Each month you submit shows up here.
            </td>
          </tr>
        </tbody>
      </table>
    </TableCard>
  )
}

export { RemittanceHistoryCard }
