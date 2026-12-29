import { addDays, daysBetween, mondayOf, shortDay, today, weekTitle } from '../../dates.js'
import { STATUSES } from '../../training.js'
import styles from './WeekStrip.module.css'

/** Dani nedelje iznad evidencije. onPick(dan): izbor dana, isti i u kalendaru */
export default function WeekStrip({ day, current, workouts, onPick }) {
  const monday = mondayOf(day)
  return (
    <nav aria-label="Dani u nedelji" className={styles.strip}>
      <p>{weekTitle(monday)} {addDays(monday, 6).slice(0, 4)}.<span>Klikni na dan da vidiš i upišeš trening</span></p>
      <div>
        <button type="button" className={styles.arrow} aria-label="Prethodna nedelja" onClick={() => onPick(addDays(day, -7))}>‹</button>
        {daysBetween(monday, addDays(monday, 6)).map((item) => {
          const all = workouts.filter((workout) => workout.scheduled_on === item)
          const shown = (item === day && all.find((workout) => workout.id === current)) || all[0]
          const more = all.length > 1 ? ` + ${all.length - 1}` : ''
          return (
            <button
              type="button"
              key={item}
              onClick={() => onPick(item)}
              aria-current={item === day ? 'date' : undefined}
              className={`${styles.day} ${styles[shown?.status ?? 'rest']} ${item === today() ? styles.today : ''}`}
            >
              <small>{shortDay(item)}</small>
              <strong>{shown ? shown.name + more : 'Odmor'}</strong>
              <span>{item === today() ? 'Danas' : shown ? STATUSES[shown.status] : 'Slobodan dan'}</span>
            </button>
          )
        })}
        <button type="button" className={styles.arrow} aria-label="Sledeća nedelja" onClick={() => onPick(addDays(day, 7))}>›</button>
      </div>
    </nav>
  )
}
