import { Link } from 'react-router'
import { addDays, daysBetween, mondayOf, shortDay, today, weekTitle } from '../../dates.js'
import { STATUSES } from '../../training.js'
import styles from './WeekStrip.module.css'

/** Dani nedelje iznad evidencije: klik otvara trening tog dana, a dan odmora vodi u kalendar. */
export default function WeekStrip({ day, current, workouts }) {
  const monday = mondayOf(day)
  return (
    <nav aria-label="Dani u nedelji" className={styles.strip}>
      <p>{weekTitle(monday)} {day.slice(0, 4)}.</p>
      <div>
        <Link to={`/moj-plan?prikaz=nedelja&dan=${addDays(monday, -7)}`} className={styles.arrow} aria-label="Prethodna nedelja">‹</Link>
        {daysBetween(monday, addDays(monday, 6)).map((item) => {
          const all = workouts.filter((workout) => workout.scheduled_on === item)
          const shown = (item === day && all.find((workout) => workout.id === current)) || all[0]
          const more = all.length > 1 ? ` + ${all.length - 1}` : ''
          return (
            <Link
              key={item}
              to={shown ? `/moj-plan/trening/${shown.id}` : `/moj-plan?dan=${item}`}
              aria-current={item === day ? 'page' : undefined}
              className={`${styles.day} ${styles[shown?.status ?? 'rest']} ${item === today() ? styles.today : ''}`}
            >
              <small>{shortDay(item)}</small>
              <strong>{shown ? shown.name + more : 'Odmor'}</strong>
              <span>{item === today() ? 'Danas' : shown ? STATUSES[shown.status] : 'Slobodan dan'}</span>
            </Link>
          )
        })}
        <Link to={`/moj-plan?prikaz=nedelja&dan=${addDays(monday, 7)}`} className={styles.arrow} aria-label="Sledeća nedelja">›</Link>
      </div>
    </nav>
  )
}
