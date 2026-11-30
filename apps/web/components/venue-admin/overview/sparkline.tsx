const WIDTH = 84
const HEIGHT = 30

/** Tiny trend line (design 84x30 polyline). Values are plain numbers, oldest first. */
function Sparkline({
  values,
  className,
}: {
  values: readonly number[]
  className: string
}): React.JSX.Element | null {
  if (values.length < 2) return null
  const max = Math.max(...values)
  const min = Math.min(...values)
  const range = max - min || 1
  const step = (WIDTH - 4) / (values.length - 1)
  const points = values
    .map((value, i) => {
      const x = 2 + i * step
      const y =
        max === min
          ? HEIGHT - 5
          : HEIGHT - 5 - ((value - min) / range) * (HEIGHT - 10)
      return `${x.toFixed(1)},${y.toFixed(1)}`
    })
    .join(" ")
  return (
    <svg
      aria-hidden="true"
      className={className}
      height={HEIGHT}
      viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
      width={WIDTH}
    >
      <polyline
        fill="none"
        points={points}
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={2}
      />
    </svg>
  )
}

export { Sparkline }
