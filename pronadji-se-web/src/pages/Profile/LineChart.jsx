import { addMonths, firstOfMonth } from '../../dates.js'
import { formatDate, formatNumber } from '../../format.js'
import styles from './LineChart.module.css'

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'Maj', 'Jun', 'Jul', 'Avg', 'Sep', 'Okt', 'Nov', 'Dec']
const MAX_MONTHS = 10
const MAX_DOTS = 24
const time = (day) => new Date(`${day}T00:00`).getTime()

/** Okrugle vrednosti na levoj ivici: 78, 80, 82... */
function ticksFor(values) {
  const low = Math.min(...values)
  const high = Math.max(...values)
  // Najmanji raspon, da promena od 0,2 kg ne izgleda kao veliki skok
  const range = Math.max(high - low, 4)
  const step = [1, 2, 5, 10, 20, 50].find((size) => range / size <= 6) ?? 100
  const first = Math.floor((low - step * 0.3) / step) * step
  const count = Math.ceil((high + step * 0.3 - first) / step)
  return Array.from({ length: count + 1 }, (_, index) => first + index * step)
}

/** Prvi u mesecu, od prvog do poslednjeg merenja. Kad ih je mnogo, preskaču se. */
function monthsFor(first, last) {
  const months = []
  for (let day = addMonths(firstOfMonth(first), 1); day <= last; day = addMonths(day, 1)) months.push(day)
  const every = Math.ceil(months.length / MAX_MONTHS)
  return months.filter((_, index) => index % every === 0)
}

/**
 * Linija kroz vreme, sa pravim razmakom između datuma.
 * points: [{ date, value }] od najstarijeg; goal: vrednost cilja, isprekidana linija
 */
export default function LineChart({ points, unit, digits, goal = null, label }) {
  const ticks = ticksFor([...points.map((point) => point.value), ...(goal === null ? [] : [goal])])
  const [bottom, top] = [ticks[0], ticks.at(-1)]
  const [first, last] = [points[0], points.at(-1)]
  const [from, to] = [time(first.date), time(last.date)]
  const x = (day) => ((time(day) - from) / (to - from)) * 100
  const y = (value) => ((top - value) / (top - bottom)) * 100
  const text = (value) => `${formatNumber(value, digits)} ${unit}`
  const line = points.map((point) => `${x(point.date)},${y(point.value)}`).join(' ')
  const months = monthsFor(first.date, last.date)

  return (
    <figure className={styles.chart} aria-label={`${label}: od ${text(first.value)} (${formatDate(first.date)}) do ${text(last.value)} (${formatDate(last.date)})`} role="img">
      <div className={styles.plot}>
        {ticks.map((tick) => <span key={tick} className={styles.tick} style={{ top: `${y(tick)}%` }}>{tick}</span>)}
        <div className={styles.area}>
          <svg viewBox="0 0 100 100" preserveAspectRatio="none">
            <polygon points={`0,100 ${line} 100,100`} />
            {goal !== null && <line x1="0" x2="100" y1={y(goal)} y2={y(goal)} />}
            <polyline points={line} />
          </svg>
          {goal !== null && <span className={styles.goal} style={{ top: `${y(goal)}%` }}>Cilj {text(goal)}</span>}
          {points.map((point, index) => {
            const edge = index === 0 || index === points.length - 1
            if (!edge && points.length > MAX_DOTS) return null
            return <i key={`${point.date}-${index}`} className={edge ? styles.edge : undefined} style={{ left: `${x(point.date)}%`, top: `${y(point.value)}%` }} title={`${formatDate(point.date)}: ${text(point.value)}`} />
          })}
          <span className={styles.first} style={{ top: `${y(first.value)}%` }}>{text(first.value)}</span>
          <span className={styles.last} style={{ top: `${y(last.value)}%` }}>{text(last.value)}</span>
        </div>
      </div>
      <div className={styles.months}>
        {months.length > 1
          ? months.map((day) => <span key={day} style={{ left: `${x(day)}%` }}>{MONTHS[Number(day.slice(5, 7)) - 1]}</span>)
          : <><span style={{ left: 0 }} className={styles.left}>{formatDate(first.date)}</span><span style={{ left: '100%' }} className={styles.right}>{formatDate(last.date)}</span></>}
      </div>
    </figure>
  )
}
