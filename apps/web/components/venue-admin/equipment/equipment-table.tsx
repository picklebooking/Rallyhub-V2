import { TD_CLASS, TH_CLASS } from "@/components/venue-admin/ui"

const COLUMNS = [
  { label: "Name", numeric: false },
  { label: "Price per hour", numeric: true },
  { label: "Quantity", numeric: true },
  { label: "Active", numeric: false },
] as const

/** Equipment table shell. Rows (with the active switch and edit action) arrive with the backend. */
function EquipmentTable(): React.JSX.Element {
  return (
    <table className="w-full min-w-[780px] border-collapse">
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
            No equipment yet. Add paddles, balls or other gear players can rent.
          </td>
        </tr>
      </tbody>
    </table>
  )
}

export { EquipmentTable }
