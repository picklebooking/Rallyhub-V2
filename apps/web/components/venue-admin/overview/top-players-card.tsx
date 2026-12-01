import {
  ComingSoon,
  ListRow,
  SectionCard,
  SectionHeader,
} from "@/components/venue-admin/ui"

const ROWS = [0, 1, 2, 3] as const

/** Top-players report layout. No per-player analytics exist yet, so every row is empty. */
function TopPlayersCard(): React.JSX.Element {
  return (
    <ComingSoon block>
      <SectionCard aria-labelledby="tp-h" className="w-full">
        <SectionHeader
          description="By bookings, last 28 days"
          id="tp-h"
          title="Top players"
        />
        {ROWS.map((row) => (
          <ListRow
            key={row}
            leading={
              <span
                aria-hidden="true"
                className="grid size-8 shrink-0 place-items-center rounded-full bg-tray text-xs font-semibold text-muted-foreground"
              >
                —
              </span>
            }
            subtitle="—"
            title={<span className="text-muted-foreground">—</span>}
            trailing={<span className="text-muted-foreground">—</span>}
          />
        ))}
      </SectionCard>
    </ComingSoon>
  )
}

export { TopPlayersCard }
