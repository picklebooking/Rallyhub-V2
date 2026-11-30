import { cn } from "@workspace/ui/lib/utils"

type CourtArtProps = {
  name: string
  maintenance: boolean
}

/** Top-down court sketch; colours follow the theme through currentColor. */
function CourtArt({ name, maintenance }: CourtArtProps): React.JSX.Element {
  return (
    <svg
      aria-label={`${name} layout${maintenance ? ", under maintenance" : ""}`}
      className={cn(
        "block w-full rounded-lg",
        maintenance
          ? "bg-warn-soft text-warn"
          : "bg-primary-soft text-primary-soft-foreground"
      )}
      role="img"
      viewBox="0 0 200 90"
    >
      <g
        className={maintenance ? "opacity-60" : "opacity-70"}
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
      >
        <rect height="70" rx="2" width="172" x="14" y="10" />
        <line strokeWidth="2.5" x1="100" x2="100" y1="10" y2="80" />
        <line x1="68" x2="68" y1="10" y2="80" />
        <line x1="132" x2="132" y1="10" y2="80" />
        <line x1="14" x2="68" y1="45" y2="45" />
        <line x1="132" x2="186" y1="45" y2="45" />
      </g>
    </svg>
  )
}

export { CourtArt }
