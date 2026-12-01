import { TD_CLASS, TH_CLASS } from "@/components/venue-admin/ui"

const COLUMNS = ["Ticket", "Category", "Status", "Updated"] as const

/** Support tickets. No ticket backend yet, so it always shows the empty state. */
function TicketsTable(): React.JSX.Element {
  return (
    <table className="w-full min-w-[620px] border-collapse">
      <thead>
        <tr>
          {COLUMNS.map((column) => (
            <th className={TH_CLASS} key={column}>
              {column}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        <tr>
          <td
            className={`${TD_CLASS} border-b-0 py-10 text-center text-[13px] text-muted-foreground`}
            colSpan={COLUMNS.length}
          >
            No tickets yet. Anything you report shows up here until it is
            resolved.
          </td>
        </tr>
      </tbody>
    </table>
  )
}

export { TicketsTable }
