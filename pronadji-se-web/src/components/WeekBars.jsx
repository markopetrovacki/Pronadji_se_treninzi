import { tinyDate } from '../dates.js'
import { formatDate } from '../format.js'
import styles from './WeekBars.module.css'

/** Planirani i odrađeni treninzi po nedeljama. weeks: [{ start, planned, done }], current: tekući ponedeljak */
export default function WeekBars({ weeks, current }) {
  const highest = Math.max(4, ...weeks.map((week) => week.planned))
  const step = highest > 8 ? 4 : 2
  const top = Math.ceil(highest / step) * step
  const ticks = Array.from({ length: top / step + 1 }, (_, index) => index * step)
  const { length } = weeks
  // Kad je nedelja mnogo, datum ima svaka druga, četvrta ili osma
  const every = length > 26 ? 8 : length > 13 ? 4 : length > 8 ? 2 : 1
  const size = length > 26 ? `${styles.narrow} ${styles.year}` : length > 8 ? styles.narrow : undefined

  return (
    <div className={styles.chart}>
      <div className={styles.grid} aria-hidden="true">
        {ticks.map((tick) => <span key={tick} style={{ bottom: `${(tick / top) * 100}%` }}>{tick}</span>)}
      </div>
      <ol className={size}>
        {weeks.map((week, index) => {
          const now = week.start === current
          // Računa se od kraja, da tekuća nedelja uvek ima datum
          const labeled = (length - 1 - index) % every === 0
          return (
            <li key={week.start} title={`Nedelja od ${formatDate(week.start)}: ${week.done} od ${week.planned}`}>
              <div>
                <span style={{ height: `${(week.planned / top) * 100}%` }}><b>{week.planned}</b></span>
                <span className={styles.doneBar} style={{ height: `${(week.done / top) * 100}%` }}><b>{week.done}</b></span>
              </div>
              <small className={now ? styles.current : undefined}>
                {labeled && (now ? <>{tinyDate(week.start)}<i> (u toku)</i></> : <><i>od </i>{tinyDate(week.start)}</>)}
              </small>
            </li>
          )
        })}
      </ol>
    </div>
  )
}
