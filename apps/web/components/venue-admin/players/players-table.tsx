import { TD_CLASS, TH_CLASS } from "@/components/venue-admin/ui"

const COLUMNS = [
  { label: "Player", numeric: false },
  { label: "Tier", numeric: false },
  { label: "Bookings", numeric: true },
  { label: "Total spent", numeric: true },
  { label: "Credits", numeric: true },
  { label: "Last visit", numeric: false },
] as const

/** Players table shell. Rows arrive once a players endpoint exists. */
function PlayersTable(): React.JSX.Element {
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
          <th className={`${TH_CLASS} w-12`}>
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
            The player list is coming soon. Players will appear here once it is available.
          </td>
        </tr>
      </tbody>
    </table>
  )
}

export { PlayersTable }
