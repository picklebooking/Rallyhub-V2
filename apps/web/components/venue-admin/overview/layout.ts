/** Design `.split` (2fr / 1fr) and `.three` grids; they stack under 900px. */
const SPLIT =
  "grid grid-cols-1 items-start gap-5 min-[901px]:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]"
const THREE = "grid grid-cols-1 items-start gap-5 min-[901px]:grid-cols-3"

export { SPLIT, THREE }
