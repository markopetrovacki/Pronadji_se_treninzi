import styles from './TrendLine.module.css'

/** Najmanji okrugao korak sa kojim na osi ima najviše pet podela */
const stepFor = (highest) => [1, 2, 5, 10, 20, 25, 50, 100, 200].find((step) => highest / step <= 5) ?? 500

/**
 * Linija od nule. points: [{ key, label, value, title }]; value je null kada podatka nema.
 * text(vrednost): natpis na osi; last: natpis iznad poslednje tačke
 */
export default function TrendLine({ points, text, last, label, every = 1 }) {
  const known = points.map((point, index) => ({ ...point, index })).filter((point) => point.value !== null)
  const highest = Math.max(1, ...known.map((point) => point.value))
  const step = stepFor(highest)
  const top = Math.ceil(highest / step) * step
  const x = (index) => (points.length > 1 ? (index / (points.length - 1)) * 100 : 50)
  const y = (value) => (1 - value / top) * 100
  const line = known.map((point) => `${x(point.index)},${y(point.value)}`).join(' ')
  const end = known.at(-1)

  return (
    <figure className={styles.chart} role="img" aria-label={`${label}: ${known.map((point) => point.title).join(', ')}`}>
      <div className={styles.plot}>
        {Array.from({ length: top / step + 1 }, (_, index) => index * step).map((tick) => (
          <span key={tick} className={styles.tick} style={{ top: `${y(tick)}%` }}>{text(tick)}</span>
        ))}
        <div className={styles.area}>
          {known.length > 1 && (
            <svg viewBox="0 0 100 100" preserveAspectRatio="none">
              <polygon points={`${x(known[0].index)},100 ${line} ${x(end.index)},100`} />
              <polyline points={line} />
            </svg>
          )}
          {known.map((point) => (points.length <= 26 || point === end) && (
            <i key={point.key} style={{ left: `${x(point.index)}%`, top: `${y(point.value)}%` }} title={point.title} />
          ))}
          {end && last && <strong style={{ left: `${x(end.index)}%`, top: `${y(end.value)}%` }}>{last}</strong>}
        </div>
      </div>
      <div className={styles.labels}>
        {points.map((point, index) => (points.length - 1 - index) % every === 0 && (
          <span key={point.key} style={{ left: `${x(index)}%` }}>{point.label}</span>
        ))}
      </div>
    </figure>
  )
}
